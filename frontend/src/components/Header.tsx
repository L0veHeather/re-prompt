import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import { checkHealth } from '../api'
import { Sparkles, PanelLeftClose, PanelLeft } from 'lucide-react'

export const Header = () => {
    const { sidebarOpen, toggleSidebar } = useStore()
    const [healthy, setHealthy] = useState<boolean | null>(null)

    useEffect(() => {
        const check = async () => setHealthy(await checkHealth())
        check()
        const interval = setInterval(check, 30000)
        return () => clearInterval(interval)
    }, [])

    return (
        <header className="h-14 flex items-center justify-between px-5 border-b border-gray-200 bg-white z-50 flex-shrink-0">
            <div className="flex items-center gap-3">
                <button
                    onClick={toggleSidebar}
                    className="btn-ghost p-2 rounded-lg"
                    title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
                >
                    {sidebarOpen ? (
                        <PanelLeftClose className="w-4 h-4" />
                    ) : (
                        <PanelLeft className="w-4 h-4" />
                    )}
                </button>

                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-blue-500 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <h1 className="text-sm font-bold tracking-tight text-gray-900 leading-none">
                            re-prompt
                        </h1>
                        <p className="text-[10px] text-gray-400 font-medium">
                            提示词逆向工程
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs">
                    <div
                        className={`w-2 h-2 rounded-full transition-colors duration-500 ${healthy === null
                                ? 'bg-gray-300 animate-pulse'
                                : healthy
                                    ? 'bg-emerald-400'
                                    : 'bg-red-400'
                            }`}
                    />
                    <span className="text-gray-400 font-medium">
                        {healthy === null ? '检测中...' : healthy ? '后端已连接' : '后端离线'}
                    </span>
                </div>
            </div>
        </header>
    )
}
