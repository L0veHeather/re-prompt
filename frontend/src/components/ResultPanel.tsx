import { useState } from 'react'
import {
    Activity,
    Sparkles,
    Plus,
    Minus,
    Info,
    Copy,
    Check,
    ChevronDown,
    ChevronUp,
} from 'lucide-react'
import type { AnalysisResponse, PromptDetail, ColorInfo } from '../store/useStore'

// ---------------------------------------------------------------------------
// 置信度条
// ---------------------------------------------------------------------------

const ConfidenceBar = ({ value }: { value: number }) => {
    const pct = Math.round(value * 100)
    const color = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-400'
    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ease-out ${color}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[10px] font-mono text-gray-400 tabular-nums w-8 text-right">{pct}%</span>
        </div>
    )
}

// ---------------------------------------------------------------------------
// 提示词卡片
// ---------------------------------------------------------------------------

const PromptCard = ({ prompt, variant, index }: { prompt: PromptDetail; variant: 'added' | 'removed'; index: number }) => {
    const isAdded = variant === 'added'
    return (
        <div className="card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card animate-slide-up" style={{ animationDelay: `${index * 60}ms` }}>
            <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                    <div className={`w-5 h-5 rounded-md flex items-center justify-center ${isAdded ? 'bg-emerald-50 text-emerald-500' : 'bg-red-50 text-red-500'}`}>
                        {isAdded ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                    </div>
                    <span className={`font-semibold text-sm ${isAdded ? 'text-emerald-700' : 'text-red-600 line-through decoration-red-300'}`}>
                        {prompt.term}
                    </span>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${isAdded ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                    {Math.round(prompt.confidence * 100)}%
                </span>
            </div>
            <ConfidenceBar value={prompt.confidence} />
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">{prompt.reason}</p>
        </div>
    )
}

// ---------------------------------------------------------------------------
// 颜色色块
// ---------------------------------------------------------------------------

const ColorSwatch = ({ color }: { color: ColorInfo }) => (
    <div className="flex items-center gap-2 text-xs">
        <div className="w-5 h-5 rounded-md ring-1 ring-gray-200 shadow-sm" style={{ backgroundColor: color.hex }} />
        <span className="font-mono text-gray-500">{color.hex}</span>
        <span className="text-gray-400">{color.percentage}%</span>
    </div>
)

// ---------------------------------------------------------------------------
// 结果面板
// ---------------------------------------------------------------------------

export const ResultPanel = ({ analysis }: { analysis: AnalysisResponse }) => {
    const llm = analysis.llm_result
    const facts = analysis.hard_facts
    const [copied, setCopied] = useState(false)
    const [showRaw, setShowRaw] = useState(false)

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    if (!llm) {
        return (
            <div className="card bg-amber-50 border-amber-200 p-6 animate-slide-up">
                <h3 className="text-amber-700 font-semibold flex items-center gap-2 mb-3">
                    <Info className="w-5 h-5" />
                    {analysis.error_message ? 'LLM 分析失败' : '部分结果（无 LLM 响应）'}
                </h3>
                {analysis.error_message && (
                    <p className="text-amber-600 text-sm mb-4">{analysis.error_message}</p>
                )}
                <div className="bg-white rounded-xl p-4 mt-2 border border-amber-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">硬特征数据</p>
                    <p className="text-sm text-gray-700">{facts.summary || '无数据'}</p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-5 pb-12 animate-fade-in">
            {/* 硬特征 + 风格摘要 */}
            <div className="card p-6">
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Activity className="w-3.5 h-3.5" />
                            确定性硬特征
                        </h3>
                        <p className="text-sm text-gray-600 leading-relaxed mb-3">{facts.summary}</p>

                        {facts.image_facts && (
                            <div className="grid grid-cols-2 gap-4 mt-4">
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-2">原图主色调</p>
                                    <div className="space-y-1.5">
                                        {facts.image_facts.dominant_colors_a.slice(0, 4).map((c, i) => <ColorSwatch key={i} color={c} />)}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-2">对比图主色调</p>
                                    <div className="space-y-1.5">
                                        {facts.image_facts.dominant_colors_b.slice(0, 4).map((c, i) => <ColorSwatch key={i} color={c} />)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {facts.text_facts && (
                            <div className="grid grid-cols-3 gap-3 mt-4">
                                <div className="bg-brand-50/50 rounded-xl p-3 text-center border border-brand-100">
                                    <p className="text-lg font-bold text-brand-600 font-mono">{(facts.text_facts.similarity_ratio * 100).toFixed(0)}%</p>
                                    <p className="text-[10px] text-gray-500 uppercase">相似度</p>
                                </div>
                                <div className="bg-emerald-50/50 rounded-xl p-3 text-center border border-emerald-100">
                                    <p className="text-lg font-bold text-emerald-600 font-mono">+{facts.text_facts.added_words.length}</p>
                                    <p className="text-[10px] text-gray-500 uppercase">新增词</p>
                                </div>
                                <div className="bg-red-50/50 rounded-xl p-3 text-center border border-red-100">
                                    <p className="text-lg font-bold text-red-500 font-mono">-{facts.text_facts.removed_words.length}</p>
                                    <p className="text-[10px] text-gray-500 uppercase">删除词</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex-1 md:border-l border-gray-100 md:pl-6">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                            风格变化摘要
                        </h3>
                        <p className="text-sm text-gray-600 leading-relaxed">{llm.style_shift_summary}</p>
                    </div>
                </div>
            </div>

            {/* 增删提示词 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-red-600">
                        <div className="w-6 h-6 rounded-lg bg-red-50 flex items-center justify-center">
                            <Minus className="w-3.5 h-3.5 text-red-500" />
                        </div>
                        删除的提示词
                        {llm.removed_prompts.length > 0 && <span className="tag-red text-[10px]">{llm.removed_prompts.length}</span>}
                    </h3>
                    {llm.removed_prompts.length > 0 ? (
                        <div className="space-y-3">
                            {llm.removed_prompts.map((p, i) => <PromptCard key={i} prompt={p} variant="removed" index={i} />)}
                        </div>
                    ) : (
                        <div className="card p-6 text-center"><p className="text-sm text-gray-400 italic">未检测到删除项</p></div>
                    )}
                </div>

                <div className="space-y-3">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                        <div className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center">
                            <Plus className="w-3.5 h-3.5 text-emerald-500" />
                        </div>
                        新增的提示词
                        {llm.added_prompts.length > 0 && <span className="tag-green text-[10px]">{llm.added_prompts.length}</span>}
                    </h3>
                    {llm.added_prompts.length > 0 ? (
                        <div className="space-y-3">
                            {llm.added_prompts.map((p, i) => <PromptCard key={i} prompt={p} variant="added" index={i} />)}
                        </div>
                    ) : (
                        <div className="card p-6 text-center"><p className="text-sm text-gray-400 italic">未检测到新增项</p></div>
                    )}
                </div>
            </div>

            {/* 推断完整提示词 */}
            <div className="card p-6 bg-gradient-to-br from-brand-50/30 to-purple-50/20 relative">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">推断的完整提示词（文件 B）</h3>
                    <button onClick={() => handleCopy(llm.inferred_full_prompt)} className="btn-ghost text-xs gap-1.5 px-3 py-1.5">
                        {copied ? <><Check className="w-3.5 h-3.5 text-emerald-500" /><span className="text-emerald-600">已复制</span></> : <><Copy className="w-3.5 h-3.5" />复制</>}
                    </button>
                </div>
                <p className="text-gray-700 font-mono text-sm leading-relaxed selection:bg-brand-200/30 whitespace-pre-wrap">{llm.inferred_full_prompt}</p>
            </div>

            {/* 原始响应 */}
            {llm.raw_response && (
                <div className="card p-4">
                    <button onClick={() => setShowRaw(!showRaw)} className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-600 transition-colors w-full">
                        {showRaw ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        原始 LLM 响应
                    </button>
                    {showRaw && (
                        <pre className="mt-3 text-[11px] text-gray-500 font-mono whitespace-pre-wrap bg-gray-50 rounded-lg p-3 max-h-60 overflow-auto border border-gray-100">
                            {llm.raw_response}
                        </pre>
                    )}
                </div>
            )}
        </div>
    )
}
