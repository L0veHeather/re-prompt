import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ModelConfig {
  id: string
  provider: string
  name: string
  base_url: string
  api_key: string
  is_vision: boolean
  model_identifier: string
}

export interface PromptDetail {
  term: string
  confidence: number
  reason: string
}

export interface LLMResult {
  added_prompts: PromptDetail[]
  removed_prompts: PromptDetail[]
  style_shift_summary: string
  inferred_full_prompt: string
  raw_response?: string
}

export interface ColorInfo {
  r: number
  g: number
  b: number
  hex: string
  percentage: number
}

export interface TextDiffFacts {
  word_count_a: number
  word_count_b: number
  added_words: string[]
  removed_words: string[]
  similarity_ratio: number
  line_diff_summary: string
  char_count_a: number
  char_count_b: number
}

export interface ImageDiffFacts {
  brightness_a: number
  brightness_b: number
  brightness_shift: string
  size_a: number[] | null
  size_b: number[] | null
  dominant_colors_a: ColorInfo[]
  dominant_colors_b: ColorInfo[]
  color_histogram_shift: string
  aspect_ratio_a: string
  aspect_ratio_b: string
  metadata_a: Record<string, unknown>
  metadata_b: Record<string, unknown>
}

export interface HardFacts {
  modality: string
  text_facts: TextDiffFacts | null
  image_facts: ImageDiffFacts | null
  summary: string
}

export interface AnalysisResponse {
  status: string
  modality: string
  hard_facts: HardFacts
  llm_result: LLMResult | null
  error_message: string | null
}

export interface AnalysisHistoryItem {
  id: string
  timestamp: number
  modality: string
  file_a_name: string
  file_b_name: string
  result: AnalysisResponse
}

export interface SystemPrompts {
  image: string
  text: string
  [key: string]: string
}

// ---------------------------------------------------------------------------
// Model Presets (预设模型)
// ---------------------------------------------------------------------------

export interface ModelPreset {
  name: string
  provider: string
  base_url: string
  model_identifier: string
  is_vision: boolean
  description: string
}

export const MODEL_PRESETS: ModelPreset[] = [
  {
    name: 'GPT-4o',
    provider: 'openai',
    base_url: 'https://api.openai.com/v1',
    model_identifier: 'gpt-4o',
    is_vision: true,
    description: 'OpenAI 旗舰多模态模型，支持图片理解',
  },
  {
    name: 'GPT-4o Mini',
    provider: 'openai',
    base_url: 'https://api.openai.com/v1',
    model_identifier: 'gpt-4o-mini',
    is_vision: true,
    description: '轻量版 GPT-4o，速度更快、成本更低',
  },
  {
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    base_url: 'https://api.anthropic.com/v1',
    model_identifier: 'claude-3-5-sonnet-20241022',
    is_vision: true,
    description: 'Anthropic 旗舰模型，擅长分析推理',
  },
  {
    name: 'DeepSeek V3',
    provider: 'deepseek',
    base_url: 'https://api.deepseek.com/v1',
    model_identifier: 'deepseek-chat',
    is_vision: false,
    description: 'DeepSeek 文本模型，国内直连',
  },
  {
    name: 'Qwen VL Max',
    provider: 'qwen',
    base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model_identifier: 'qwen-vl-max',
    is_vision: true,
    description: '通义千问视觉模型，支持图片理解',
  },
  {
    name: 'Qwen Max',
    provider: 'qwen',
    base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model_identifier: 'qwen-max',
    is_vision: false,
    description: '通义千问旗舰文本模型',
  },
  {
    name: 'GLM-4V Plus',
    provider: 'zhipu',
    base_url: 'https://open.bigmodel.cn/api/paas/v4',
    model_identifier: 'glm-4v-plus',
    is_vision: true,
    description: '智谱 GLM 视觉模型',
  },
  {
    name: '自定义模型',
    provider: 'custom',
    base_url: '',
    model_identifier: '',
    is_vision: false,
    description: '手动填写 OpenAI 兼容的 API 地址',
  },
]

// ---------------------------------------------------------------------------
// Store Interface
// ---------------------------------------------------------------------------

interface AppState {
  active_model_id: string
  models: ModelConfig[]
  system_prompts: SystemPrompts

  isAnalyzing: boolean
  currentResult: AnalysisResponse | null
  analysisError: string | null

  history: AnalysisHistoryItem[]
  sidebarOpen: boolean

  // Actions
  setActiveModel: (id: string) => void
  addModel: (model: ModelConfig) => void
  updateModel: (id: string, update: Partial<ModelConfig>) => void
  deleteModel: (id: string) => void
  updateSystemPrompt: (modality: string, prompt: string) => void

  setAnalyzing: (loading: boolean) => void
  setCurrentResult: (result: AnalysisResponse | null) => void
  setAnalysisError: (error: string | null) => void
  addToHistory: (item: AnalysisHistoryItem) => void
  clearHistory: () => void

  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void

  // Quick add from preset
  addFromPreset: (preset: ModelPreset, apiKey: string) => void
}

// ---------------------------------------------------------------------------
// Default Prompts
// ---------------------------------------------------------------------------

const defaultImagePrompt =
  '作为提示词逆向专家，请从结构轮廓、材质质感、抽象程度、色彩色调、渐变光效、构图比例、光影方向、景深层次、主体识别、艺术风格、情绪氛围、装饰细节共十二个维度逐一分析图A和图B的差异，结合硬特征数据（边缘密度、透明度、色温、纹理复杂度等），推断造成这些变化的提示词修改。每个推断项应尽可能具体，例如"玻璃轮廓结构"而非笼统的"风格变化"。严格以JSON格式返回。'

const defaultTextPrompt =
  '作为NLP分析师，请从语气口吻、长度详略、用词术语、格式结构、创意修辞、目标受众、逻辑论证、核心立场共八个维度逐一对比文本A和文本B的差异，结合硬特征数据，推断出控制这种生成变化的底层Prompt指令或风格要求。每个推断项应尽可能具体。严格以JSON格式返回。'

export const DEFAULT_PROMPTS = {
  image: defaultImagePrompt,
  text: defaultTextPrompt,
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      active_model_id: '',
      models: [],
      system_prompts: {
        image: defaultImagePrompt,
        text: defaultTextPrompt,
      },

      isAnalyzing: false,
      currentResult: null,
      analysisError: null,

      history: [],
      sidebarOpen: true,

      setActiveModel: (id) => set({ active_model_id: id }),

      addModel: (model) =>
        set((state) => ({
          models: [...state.models, model],
          active_model_id: state.active_model_id || model.id,
        })),

      updateModel: (id, update) =>
        set((state) => ({
          models: state.models.map((m) =>
            m.id === id ? { ...m, ...update } : m
          ),
        })),

      deleteModel: (id) =>
        set((state) => ({
          models: state.models.filter((m) => m.id !== id),
          active_model_id:
            state.active_model_id === id
              ? state.models.find((m) => m.id !== id)?.id || ''
              : state.active_model_id,
        })),

      updateSystemPrompt: (modality, prompt) =>
        set((state) => ({
          system_prompts: { ...state.system_prompts, [modality]: prompt },
        })),

      setAnalyzing: (loading) => set({ isAnalyzing: loading }),
      setCurrentResult: (result) => set({ currentResult: result }),
      setAnalysisError: (error) => set({ analysisError: error }),

      addToHistory: (item) =>
        set((state) => ({
          history: [item, ...state.history].slice(0, 50),
        })),

      clearHistory: () => set({ history: [] }),

      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      addFromPreset: (preset, apiKey) =>
        set((state) => {
          const newModel: ModelConfig = {
            id: `model_${Date.now()}`,
            provider: preset.provider,
            name: preset.name,
            base_url: preset.base_url,
            api_key: apiKey,
            is_vision: preset.is_vision,
            model_identifier: preset.model_identifier,
          }
          return {
            models: [...state.models, newModel],
            active_model_id: state.active_model_id || newModel.id,
          }
        }),
    }),
    {
      name: 're-prompt-storage-v2',
      partials: (state) => ({
        active_model_id: state.active_model_id,
        models: state.models,
        system_prompts: state.system_prompts,
        history: state.history,
        sidebarOpen: state.sidebarOpen,
      }),
    } as any
  )
)
