import type { Preview } from '@storybook/react-vite'
import '../src/styles/tokens.scss'
import '../src/styles/fonts.scss'
import '../src/styles/base.scss'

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
