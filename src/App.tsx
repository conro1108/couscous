import { useRoute } from './routes'
import Menu from './shell/Menu'
import Sandbox from './modes/sandbox/Sandbox'
import Cooking from './modes/cooking/Cooking'
import Idle from './modes/idle/Idle'
import Story from './modes/story/Story'

export default function App() {
  const route = useRoute()

  switch (route) {
    case 'sandbox':
      return <Sandbox />
    case 'cooking':
      return <Cooking />
    case 'idle':
      return <Idle />
    case 'story':
      return <Story />
    default:
      return <Menu />
  }
}
