import { StateIcon } from '../StateIcon/StateIcon'
import styles from './CheckoutProgress.module.scss'

export type CheckoutStep = 'cart' | 'checkout' | 'payment' | 'order-confirmation'
const steps = [{ id: 'cart', label: 'Cart' }, { id: 'checkout', label: 'Checkout' }, { id: 'payment', label: 'Payment' },
  { id: 'order-confirmation', label: 'Order Confirmation' }] as const
export interface CheckoutProgressProps {
  readonly currentStep: CheckoutStep
  readonly completedSteps?: readonly CheckoutStep[]
  readonly unavailableSteps?: readonly CheckoutStep[]
}
export function CheckoutProgress({ currentStep, completedSteps = [], unavailableSteps = ['checkout', 'payment'] }: CheckoutProgressProps) {
  return <ol className={styles.progress} aria-label="Checkout progress">
    {steps.map((step, index) => {
      const state = step.id === currentStep ? 'current' : completedSteps.includes(step.id) ? 'complete' : 'upcoming'
      return <li key={step.id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
        <span className={styles.circle} aria-hidden="true">{completedSteps.includes(step.id) ? <StateIcon kind="check" /> : index + 1}</span>
        <span>{state === 'complete' && <span className="ds-visually-hidden">Completed: </span>}{step.label}</span>
        {unavailableSteps.includes(step.id) && <small>Unavailable</small>}
      </li>
    })}
  </ol>
}
