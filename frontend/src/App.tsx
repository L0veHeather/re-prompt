import { Sidebar } from './components/Sidebar'
import { MainWorkspace } from './components/MainWorkspace'
import { Header } from './components/Header'
import { useStore } from './store/useStore'

function App() {
  const { sidebarOpen } = useStore()

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-gray-50 text-gray-800 font-sans">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <div
          className={`transition-all duration-300 ease-in-out ${sidebarOpen ? 'w-80' : 'w-0'
            } overflow-hidden flex-shrink-0`}
        >
          <Sidebar />
        </div>
        <MainWorkspace />
      </div>
    </div>
  )
}

export default App
