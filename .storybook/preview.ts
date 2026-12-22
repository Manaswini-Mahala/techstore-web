import type { Preview } from '@storybook/react-vite'
import '../src/styles/tokens.css'
import '../src/styles/fonts.css'
import '../src/styles/base.css'

const preview: Preview = {
  beforeEach: ({ id }) => {
    document.documentElement.dataset.storybookPrepared = id
    return () => { delete document.documentElement.dataset.storybookPrepared }
  },
  parameters: {
    layout: 'centered',
  },
}

export default preview
