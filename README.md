<div align="center">

# ✨ re-prompt

**跨模态提示词逆向工程工具**

上传两份 AI 生成的结果（文本或图片），自动分析差异并推断出造成变化的提示词修改。

<img src="https://img.shields.io/badge/Python-3.10+-blue?logo=python&logoColor=white" /> <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" /> <img src="https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white" /> <img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript&logoColor=white" />

</div>

---

## 🧠 这是什么？

当你看到两张 AI 生成的图片（或两段 AI 生成的文本），想知道**提示词做了哪些修改**才导致了这些差异——re-prompt 就是为此而生的。

它结合了：
- **确定性硬特征分析**：边缘密度、透明度、色温、纹理复杂度、饱和度等量化指标
- **LLM 多维度推理**：从 12 个维度（图片）或 8 个维度（文本）进行结构化分析
- **可视化结果展示**：置信度、色彩对比、差异统计、一键复制推断的完整提示词

## 🎯 核心功能

| 功能 | 描述 |
|------|------|
| 📷 图片对比分析 | 支持 PNG/JPG/WebP，从结构、材质、抽象度、色彩等 12 个维度推断提示词变化 |
| 📝 文本对比分析 | 支持 TXT/MD/JSON 等，从语气、用词、修辞、逻辑等 8 个维度推断变化 |
| 🤖 多模型支持 | 内置 7 个预设模型（GPT-4o、Claude、DeepSeek、通义千问、智谱 GLM），一键添加 |
| 🔧 自定义模型 | 支持任何 OpenAI 兼容接口，手动配置 Base URL + API Key |
| 📊 硬特征提取 | 边缘密度、透明度比率、色温分析、纹理复杂度、主色调提取 |
| 💾 分析历史 | 自动保存最近 50 条分析记录 |

##  快速开始

### 前置要求
- Python 3.10+
- Node.js 18+
- 任意一个支持的 LLM API Key

### 一键启动

```bash
git clone https://github.com/你的用户名/re-prompt.git
cd re-prompt
./start.sh
```

脚本会自动：
1. 创建 Python 虚拟环境并安装依赖
2. 安装前端 npm 依赖
3. 启动后端（http://localhost:8000）和前端（http://localhost:5173）
4. Ctrl+C 一键停止所有服务

### 手动启动

**后端：**
```bash
cd backend
python3 -m venv ../venv
source ../venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**前端：**
```bash
cd frontend
npm install
npm run dev
```

## 🔧 配置模型

启动后，在左侧边栏配置 LLM 模型：

### 方式一：快速添加（推荐）
点击「快速添加」→ 选择预设模型 → 输入 API Key → 完成

支持的预设模型：

| 模型 | 提供商 | 视觉 | 适合场景 |
|------|--------|------|----------|
| GPT-4o | OpenAI | ✅ | 图片+文本，效果最佳 |
| GPT-4o Mini | OpenAI | ✅ | 速度快、成本低 |
| Claude 3.5 Sonnet | Anthropic | ✅ | 擅长分析推理 |
| DeepSeek V3 | DeepSeek | ❌ | 国内直连，纯文本 |
| Qwen VL Max | 阿里云 | ✅ | 国内直连，支持图片 |
| Qwen Max | 阿里云 | ❌ | 国内直连，纯文本 |
| GLM-4V Plus | 智谱 | ✅ | 国内直连，支持图片 |

### 方式二：手动配置
点击「手动配置」→ 填写 Base URL、API Key、模型标识 → 支持任何 OpenAI 兼容接口

## 🏗 技术架构

```
re-prompt/
├── backend/                  # FastAPI 后端
│   ├── main.py              # API 端点 + 文件类型智能检测
│   ├── models.py            # Pydantic 结构化类型
│   ├── llm_gateway.py       # LLM 调用（重试/超时/JSON容错）
│   └── extractors/
│       ├── text.py          # 文本差异分析
│       └── image.py         # 图像硬特征提取（5项量化指标）
├── frontend/                 # React + Vite + Tailwind
│   └── src/
│       ├── store/useStore.ts # Zustand 状态管理 + 预设模型
│       ├── api.ts           # API 客户端
│       └── components/      # Header / Sidebar / MainWorkspace / ResultPanel
└── start.sh                 # 一键启动脚本
```

### 图片分析 12 维度
结构轮廓 · 材质质感 · 抽象程度 · 色彩色调 · 渐变光效 · 构图比例 · 光影方向 · 景深层次 · 主体识别 · 艺术风格 · 情绪氛围 · 装饰细节

### 文本分析 8 维度
语气口吻 · 长度详略 · 用词术语 · 格式结构 · 创意修辞 · 目标受众 · 逻辑论证 · 核心立场

## ⚠️ 注意事项

- **API Key 安全**：API Key 仅存储在浏览器的 localStorage 中，不会上传到任何服务器
- **分析准确度**：提示词逆向本质是推测而非精确还原，AI 生成具有随机性，同一提示词每次生成结果不同
- **文件大小限制**：单个文件最大 20MB
- **本地运行**：所有分析在你自己的机器上完成，文件不会离开本地

## 📄 License

MIT
