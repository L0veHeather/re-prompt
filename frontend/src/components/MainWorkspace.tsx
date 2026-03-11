import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import {
    Upload,
    ArrowRight,
    Loader2,
    FileText,
    ImageIcon,
    Zap,
} from 'lucide-react'
import { useStore } from '../store/useStore'
import { analyzePrompt } from '../api'
import { ResultPanel } from './ResultPanel'

export const MainWorkspace = () => {
    const [fileA, setFileA] = useState<File | null>(null)
    const [fileB, setFileB] = useState<File | null>(null)
    const [previewA, setPreviewA] = useState<string | null>(null)
    const [previewB, setPreviewB] = useState<string | null>(null)
    const [textPreviewA, setTextPreviewA] = useState<string | null>(null)
    const [textPreviewB, setTextPreviewB] = useState<string | null>(null)

    const {
        active_model_id,
        models,
        system_prompts,
        isAnalyzing,
        currentResult,
        analysisError,
        setAnalyzing,
        setCurrentResult,
        setAnalysisError,
        addToHistory,
    } = useStore()

    const handleFile = (
        files: File[],
        setFile: (f: File | null) => void,
        setImgPreview: (p: string | null) => void,
        setTxtPreview: (p: string | null) => void
    ) => {
        const file = files[0]
        if (!file) return
        setFile(file)
        if (file.type.startsWith('image/')) {
            setImgPreview(URL.createObjectURL(file))
            setTxtPreview(null)
        } else {
            setImgPreview(null)
            const reader = new FileReader()
            reader.onload = (e) => {
                const text = e.target?.result as string
                setTxtPreview(text.slice(0, 500))
            }
            reader.readAsText(file)
        }
    }

    const onDropA = useCallback(
        (f: File[]) => handleFile(f, setFileA, setPreviewA, setTextPreviewA), []
    )
    const onDropB = useCallback(
        (f: File[]) => handleFile(f, setFileB, setPreviewB, setTextPreviewB), []
    )

    const dzA = useDropzone({ onDrop: onDropA, maxFiles: 1 })
    const dzB = useDropzone({ onDrop: onDropB, maxFiles: 1 })

    const handleAnalyze = async () => {
        if (!fileA || !fileB) {
            setAnalysisError('请先上传两个文件')
            return
        }
        if (!active_model_id || models.length === 0) {
            setAnalysisError('请先在左侧配置一个模型')
            return
        }
        setAnalyzing(true)
        setAnalysisError(null)
        setCurrentResult(null)

        try {
            const configStr = JSON.stringify({ active_model_id, models, system_prompts })
            const result = await analyzePrompt(fileA, fileB, configStr)

            if (result.status === 'error') {
                setAnalysisError(result.error_message || '分析失败')
            } else {
                setCurrentResult(result)
                addToHistory({
                    id: `analysis_${Date.now()}`,
                    timestamp: Date.now(),
                    modality: result.modality,
                    file_a_name: fileA.name,
                    file_b_name: fileB.name,
                    result,
                })
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : '发生未知错误'
            setAnalysisError(msg)
        } finally {
            setAnalyzing(false)
        }
    }

    const renderDropzone = (
        file: File | null,
        imgPreview: string | null,
        txtPreview: string | null,
        label: string,
        sublabel: string,
        isDragActive: boolean,
        rootProps: Record<string, unknown>,
        inputProps: Record<string, unknown>
    ) => (
        <div
            {...rootProps}
            className={`dropzone w-full flex-1 min-h-[260px] p-6 ${isDragActive ? 'dropzone-active' : ''
                } ${file ? 'border-solid border-gray-200' : ''}`}
        >
            <input {...inputProps} />
            {file ? (
                <div className="flex flex-col items-center justify-center gap-3 animate-fade-in">
                    {imgPreview ? (
                        <div className="relative">
                            <img src={imgPreview} alt="preview" className="max-h-36 rounded-xl shadow-card object-contain" />
                            <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-brand-500 rounded-full flex items-center justify-center">
                                <ImageIcon className="w-3 h-3 text-white" />
                            </div>
                        </div>
                    ) : (
                        <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center">
                            <FileText className="w-7 h-7 text-brand-500" />
                        </div>
                    )}
                    {txtPreview && (
                        <div className="w-full max-w-xs bg-gray-50 rounded-lg p-3 border border-gray-100">
                            <pre className="text-[11px] text-gray-500 font-mono whitespace-pre-wrap line-clamp-3 leading-relaxed">
                                {txtPreview}
                            </pre>
                        </div>
                    )}
                    <div className="text-center">
                        <p className="font-semibold text-sm text-gray-700 truncate max-w-[200px]">{file.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center gap-3 text-gray-400">
                    <div className={`w-12 h-12 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all duration-300 ${isDragActive ? 'border-brand-400 bg-brand-50 scale-110' : 'border-gray-300'
                        }`}>
                        <Upload className={`w-5 h-5 transition-all duration-300 ${isDragActive ? 'text-brand-500 scale-110' : ''}`} />
                    </div>
                    <div className="text-center">
                        <p className="font-medium text-sm text-gray-600">{label}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{sublabel}</p>
                    </div>
                    <p className="text-[11px] text-gray-400">拖放文件或点击选择</p>
                </div>
            )}
        </div>
    )

    return (
        <main className="flex-1 overflow-y-auto bg-gray-50">
            <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
                {/* Hero */}
                <div className="text-center space-y-2 animate-fade-in">
                    <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
                        提示词逆向工程
                    </h1>
                    <p className="text-gray-500 text-sm max-w-lg mx-auto leading-relaxed">
                        上传两份 AI 生成的结果（文本或图片），自动分析并推断出造成差异的提示词变化
                    </p>
                </div>

                {/* Dropzones */}
                <div className="flex items-stretch gap-4 flex-col md:flex-row animate-slide-up">
                    {renderDropzone(fileA, previewA, textPreviewA, '原始文件 A', '修改前 / 原始版本', dzA.isDragActive, dzA.getRootProps(), dzA.getInputProps())}
                    <div className="flex items-center justify-center flex-shrink-0">
                        <div className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-soft">
                            <ArrowRight className="w-4 h-4 text-gray-400 rotate-90 md:rotate-0" />
                        </div>
                    </div>
                    {renderDropzone(fileB, previewB, textPreviewB, '对比文件 B', '修改后 / 新版本', dzB.isDragActive, dzB.getRootProps(), dzB.getInputProps())}
                </div>

                {/* Error */}
                {analysisError && (
                    <div className="card bg-red-50 border-red-200 p-4 flex items-center gap-3 animate-slide-down">
                        <div className="w-2 h-2 rounded-full bg-red-400 flex-shrink-0" />
                        <p className="text-sm text-red-600">{analysisError}</p>
                    </div>
                )}

                {/* Analyze Button */}
                <div className="flex justify-center">
                    <button
                        onClick={handleAnalyze}
                        disabled={isAnalyzing || !fileA || !fileB}
                        className="btn-primary px-10 py-3.5 text-sm font-bold rounded-2xl"
                    >
                        {isAnalyzing ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                分析中...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Zap className="w-4 h-4" />
                                开始逆向分析
                            </span>
                        )}
                    </button>
                </div>

                {/* Skeleton Loading */}
                {isAnalyzing && (
                    <div className="space-y-4 animate-fade-in">
                        <div className="card p-6">
                            <div className="flex gap-6">
                                <div className="flex-1 space-y-3">
                                    <div className="h-4 w-32 bg-gray-100 rounded-lg animate-pulse" />
                                    <div className="h-3 w-full bg-gray-100 rounded animate-pulse" />
                                    <div className="h-3 w-3/4 bg-gray-100 rounded animate-pulse" />
                                </div>
                                <div className="flex-1 space-y-3">
                                    <div className="h-4 w-28 bg-gray-100 rounded-lg animate-pulse" />
                                    <div className="h-3 w-full bg-gray-100 rounded animate-pulse" />
                                    <div className="h-3 w-2/3 bg-gray-100 rounded animate-pulse" />
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {[0, 1].map((i) => (
                                <div key={i} className="card p-6 space-y-3">
                                    <div className="h-4 w-36 bg-gray-100 rounded-lg animate-pulse" />
                                    <div className="h-16 bg-gray-50 rounded-xl animate-pulse" />
                                    <div className="h-16 bg-gray-50 rounded-xl animate-pulse" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Results */}
                {currentResult && !isAnalyzing && <ResultPanel analysis={currentResult} />}
            </div>
        </main>
    )
}
