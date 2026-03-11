import { useState } from 'react'
import { useStore, MODEL_PRESETS, DEFAULT_PROMPTS, type ModelConfig, type ModelPreset } from '../store/useStore'
import {
    Plus,
    Trash2,
    Cpu,
    MessageSquareText,
    Eye,
    EyeOff,
    ChevronDown,
    Key,
    Tag,
    Server,
    Layers,
    Zap,
    Check,
} from 'lucide-react'

export const Sidebar = () => {
    const {
        models,
        active_model_id,
        system_prompts,
        sidebarOpen,
        setActiveModel,
        addModel,
        deleteModel,
        updateSystemPrompt,
        addFromPreset,
    } = useStore()

    const [activeTab, setActiveTab] = useState<'models' | 'prompts'>('models')
    const [addMode, setAddMode] = useState<'none' | 'preset' | 'custom'>('none')
    const [selectedPreset, setSelectedPreset] = useState<ModelPreset | null>(null)
    const [presetApiKey, setPresetApiKey] = useState('')
    const [showApiKey, setShowApiKey] = useState(false)

    const [newModel, setNewModel] = useState<Partial<ModelConfig>>({
        name: '',
        provider: 'custom',
        base_url: '',
        api_key: '',
        is_vision: false,
        model_identifier: '',
    })

    const handleAddFromPreset = () => {
        if (!selectedPreset || !presetApiKey) return
        addFromPreset(selectedPreset, presetApiKey)
        setSelectedPreset(null)
        setPresetApiKey('')
        setAddMode('none')
    }

    const handleAddCustom = () => {
        if (!newModel.name || !newModel.model_identifier) return
        addModel({
            ...newModel,
            id: `model_${Date.now()}`,
            name: newModel.name || '',
            provider: newModel.provider || 'custom',
            base_url: newModel.base_url || '',
            api_key: newModel.api_key || '',
            is_vision: newModel.is_vision ?? false,
            model_identifier: newModel.model_identifier || '',
        } as ModelConfig)
        setNewModel({ name: '', provider: 'custom', base_url: '', api_key: '', is_vision: false, model_identifier: '' })
        setAddMode('none')
    }

    if (!sidebarOpen) return null

    return (
        <aside className="w-80 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col h-full overflow-hidden">
            {/* Tab Switcher */}
            <div className="flex border-b border-gray-200">
                <button
                    className={`flex-1 py-3 text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all duration-200 ${activeTab === 'models'
                        ? 'text-brand-600 border-b-2 border-brand-500 bg-brand-50/50'
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                        }`}
                    onClick={() => setActiveTab('models')}
                >
                    <Cpu className="w-3.5 h-3.5" />
                    模型
                </button>
                <button
                    className={`flex-1 py-3 text-xs font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all duration-200 ${activeTab === 'prompts'
                        ? 'text-brand-600 border-b-2 border-brand-500 bg-brand-50/50'
                        : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                        }`}
                    onClick={() => setActiveTab('prompts')}
                >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    提示词
                </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeTab === 'models' ? (
                    <>
                        {/* Active Model Selector */}
                        {models.length > 0 && (
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                    <Layers className="w-3 h-3" />
                                    当前模型
                                </label>
                                <div className="relative">
                                    <select
                                        className="input-field appearance-none pr-8 cursor-pointer"
                                        value={active_model_id}
                                        onChange={(e) => setActiveModel(e.target.value)}
                                    >
                                        {models.map((m) => (
                                            <option key={m.id} value={m.id}>{m.name}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                                </div>
                            </div>
                        )}

                        {/* Empty state */}
                        {models.length === 0 && addMode === 'none' && (
                            <div className="text-center py-8 space-y-3">
                                <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto">
                                    <Cpu className="w-6 h-6 text-brand-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-700">还没有配置模型</p>
                                    <p className="text-xs text-gray-400 mt-1">添加一个模型来开始分析</p>
                                </div>
                            </div>
                        )}

                        {/* Model List */}
                        {models.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    已配置模型
                                </h3>
                                <div className="space-y-2">
                                    {models.map((m) => (
                                        <div
                                            key={m.id}
                                            className={`card p-3 group transition-all duration-200 ${m.id === active_model_id
                                                ? 'ring-2 ring-brand-200 border-brand-200'
                                                : 'hover:shadow-card'
                                                }`}
                                        >
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-semibold text-sm text-gray-800 truncate">{m.name}</p>
                                                        {m.is_vision && (
                                                            <span className="tag-purple text-[10px] py-0">
                                                                <Eye className="w-2.5 h-2.5" />
                                                                视觉
                                                            </span>
                                                        )}
                                                        {m.id === active_model_id && (
                                                            <span className="tag-blue text-[10px] py-0">
                                                                <Check className="w-2.5 h-2.5" />
                                                                使用中
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-gray-400 truncate mt-1 font-mono">
                                                        {m.model_identifier}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => deleteModel(m.id)}
                                                    className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 p-1 rounded-lg hover:bg-red-50"
                                                    title="删除模型"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Add Model Area */}
                        {addMode === 'none' ? (
                            <div className="space-y-2">
                                <button
                                    onClick={() => setAddMode('preset')}
                                    className="w-full card p-4 flex items-center gap-3 hover:shadow-card transition-all duration-200 cursor-pointer text-left"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                                        <Zap className="w-4 h-4 text-brand-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-700">快速添加</p>
                                        <p className="text-xs text-gray-400">从预设模型列表中选择</p>
                                    </div>
                                </button>
                                <button
                                    onClick={() => setAddMode('custom')}
                                    className="w-full card p-4 flex items-center gap-3 hover:shadow-card transition-all duration-200 cursor-pointer text-left"
                                >
                                    <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                                        <Plus className="w-4 h-4 text-gray-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-700">手动配置</p>
                                        <p className="text-xs text-gray-400">自定义 OpenAI 兼容接口</p>
                                    </div>
                                </button>
                            </div>
                        ) : addMode === 'preset' ? (
                            /* Preset Selection */
                            <div className="card p-4 space-y-3 animate-slide-down">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        选择预设模型
                                    </h3>
                                    <button onClick={() => { setAddMode('none'); setSelectedPreset(null) }} className="text-xs text-gray-400 hover:text-gray-600">
                                        取消
                                    </button>
                                </div>

                                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                                    {MODEL_PRESETS.filter(p => p.provider !== 'custom').map((preset) => (
                                        <button
                                            key={preset.model_identifier}
                                            onClick={() => setSelectedPreset(preset)}
                                            className={`w-full text-left p-3 rounded-xl transition-all duration-200 ${selectedPreset?.model_identifier === preset.model_identifier
                                                ? 'bg-brand-50 border-2 border-brand-300'
                                                : 'hover:bg-gray-50 border-2 border-transparent'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-medium text-sm text-gray-800">{preset.name}</span>
                                                <div className="flex items-center gap-1.5">
                                                    {preset.is_vision && (
                                                        <span className="tag-purple text-[10px] py-0">
                                                            <Eye className="w-2.5 h-2.5" />
                                                            视觉
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-400 mt-1">{preset.description}</p>
                                        </button>
                                    ))}
                                </div>

                                {selectedPreset && (
                                    <div className="space-y-2.5 pt-2 border-t border-gray-100 animate-fade-in">
                                        <div className="relative">
                                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                            <input
                                                type={showApiKey ? 'text' : 'password'}
                                                placeholder={`输入 ${selectedPreset.name} 的 API Key`}
                                                className="input-field pl-9 pr-9"
                                                value={presetApiKey}
                                                onChange={(e) => setPresetApiKey(e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowApiKey(!showApiKey)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                            </button>
                                        </div>
                                        <button
                                            onClick={handleAddFromPreset}
                                            disabled={!presetApiKey}
                                            className="btn-primary w-full py-2.5 text-xs"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            添加 {selectedPreset.name}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Custom Model Form */
                            <div className="card p-4 space-y-3 animate-slide-down">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                        手动配置模型
                                    </h3>
                                    <button onClick={() => setAddMode('none')} className="text-xs text-gray-400 hover:text-gray-600">
                                        取消
                                    </button>
                                </div>
                                <div className="space-y-2.5">
                                    <div className="relative">
                                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                        <input type="text" placeholder="模型名称" className="input-field pl-9"
                                            value={newModel.name} onChange={(e) => setNewModel({ ...newModel, name: e.target.value })} />
                                    </div>
                                    <div className="relative">
                                        <Server className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                        <input type="text" placeholder="Base URL（如 https://api.example.com/v1）" className="input-field pl-9"
                                            value={newModel.base_url} onChange={(e) => setNewModel({ ...newModel, base_url: e.target.value })} />
                                    </div>
                                    <div className="relative">
                                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                        <input type="password" placeholder="API Key" className="input-field pl-9"
                                            value={newModel.api_key} onChange={(e) => setNewModel({ ...newModel, api_key: e.target.value })} />
                                    </div>
                                    <div className="relative">
                                        <Cpu className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                        <input type="text" placeholder="模型标识（如 gpt-4o）" className="input-field pl-9"
                                            value={newModel.model_identifier} onChange={(e) => setNewModel({ ...newModel, model_identifier: e.target.value })} />
                                    </div>
                                    <label className="flex items-center gap-2.5 cursor-pointer py-1">
                                        <div className="relative">
                                            <input type="checkbox" className="sr-only peer"
                                                checked={newModel.is_vision} onChange={(e) => setNewModel({ ...newModel, is_vision: e.target.checked })} />
                                            <div className="w-9 h-5 bg-gray-200 rounded-full peer-checked:bg-brand-500 transition-colors duration-200" />
                                            <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full peer-checked:translate-x-4 transition-transform duration-200 shadow-sm" />
                                        </div>
                                        <span className="text-sm text-gray-600">支持图片识别</span>
                                    </label>
                                </div>
                                <button onClick={handleAddCustom} className="btn-primary w-full py-2.5 text-xs">
                                    <Plus className="w-3.5 h-3.5" />
                                    添加模型
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    /* Prompts Tab */
                    <div className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                🎨 图片分析提示词
                            </label>
                            <textarea
                                className="input-field h-40 resize-none text-xs leading-relaxed"
                                value={system_prompts.image}
                                onChange={(e) => updateSystemPrompt('image', e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                📝 文本分析提示词
                            </label>
                            <textarea
                                className="input-field h-40 resize-none text-xs leading-relaxed"
                                value={system_prompts.text}
                                onChange={(e) => updateSystemPrompt('text', e.target.value)}
                            />
                        </div>
                        <button
                            onClick={() => {
                                updateSystemPrompt('image', DEFAULT_PROMPTS.image)
                                updateSystemPrompt('text', DEFAULT_PROMPTS.text)
                            }}
                            className="btn-ghost w-full text-xs text-gray-400 border border-gray-200 hover:border-gray-300"
                        >
                            恢复默认提示词
                        </button>
                    </div>
                )}
            </div>
        </aside>
    )
}
