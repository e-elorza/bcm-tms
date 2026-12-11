import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InputField } from './field'
import { StatusBadge } from './status-badge'

describe('InputField', () => {
  it('labels the control and links the error message', () => {
    render(<InputField label="Unit" error="Unit is required" />)
    const input = screen.getByLabelText('Unit')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Unit is required')
  })
})

describe('StatusBadge', () => {
  it('always renders a text label', () => {
    render(<StatusBadge tone="green">Active</StatusBadge>)
    expect(screen.getByText('Active')).toBeVisible()
  })
})
