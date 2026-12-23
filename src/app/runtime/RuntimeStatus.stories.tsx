import { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { createConfiguration } from './configuration'
import { createRuntime } from './create-runtime'
import { RuntimeContext } from './runtime-context'
import { RuntimeStatus } from './RuntimeStatus'
import { developmentOrigin, localCustomerApiOrigin } from '../../domain/config/platform.js'

function IsolatedDiagnostics() {
  const [runtime] = useState(() => createRuntime({
    document,
    configuration: createConfiguration({
      catalogueSource: 'local', currency: 'INR', customerApiEnabled: false,
      customerApiOrigin: localCustomerApiOrigin,
    }, `${developmentOrigin}/local/`),
  }))
  useEffect(() => () => runtime.dispose(), [runtime])
  // Deliberately never start providers: diagnostics are an isolated developer surface.
  return <RuntimeContext value={runtime}><RuntimeStatus /></RuntimeContext>
}

const meta = { title: 'Development/RuntimeStatus', component: IsolatedDiagnostics } satisfies Meta<typeof IsolatedDiagnostics>
export default meta
type Story = StoryObj<typeof meta>
export const Isolated: Story = {}
