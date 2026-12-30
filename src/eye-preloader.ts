import './eye-preloader.css'
import { mountEyeExperiment } from './eyeExperiment.ts'

const dispose = mountEyeExperiment(document.querySelector<HTMLCanvasElement>('#experimental-eye')!)
window.addEventListener('pagehide', dispose, { once: true })
const hot = (import.meta as ImportMeta & { hot?: { dispose: (fn: () => void) => void } }).hot
if (hot) hot.dispose(dispose)
