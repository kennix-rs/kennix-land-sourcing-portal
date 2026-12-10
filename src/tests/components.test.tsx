import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

beforeEach(() => {
  localStorage.clear()
})

describe('Land Sourcing portal', () => {
  it('shows an empty sign-in form with no preview accounts', () => {
    render(<MemoryRouter><App/></MemoryRouter>)
    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByText('Sign in to your Kennix land sourcing workspace.')).toBeInTheDocument()
    for (const name of ['Neha Sharma', 'Vikram Bedi', 'Meera Kapoor']) expect(screen.queryByText(name)).not.toBeInTheDocument()
    expect(screen.queryByText(/Preview accounts|Preview@123/)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Work email/)).toHaveValue('')
  })

  it('filters assignments from a dashboard status link', () => {
    localStorage.setItem('kennix.land-sourcing.user.v1', 'ls-neha')
    render(<MemoryRouter initialEntries={['/requirements?status=New']}><App/></MemoryRouter>)

    expect(screen.getByRole('combobox', { name: 'Assignment status' })).toHaveValue('New')
    // Neha's own New requirement; KX-LS-2026-000244 (Neha Kapoor) is Vikram's and Jayant Kumar's
    // has options already.
    expect(screen.getByText('Rohan Khanna')).toBeInTheDocument()
    expect(screen.queryByText('Neha Kapoor')).not.toBeInTheDocument()
    expect(screen.queryByText('Jayant Kumar')).not.toBeInTheDocument()
  })

  it('offers every registered agent even before any agent is engaged', () => {
    // Rohan Khanna's requirement is New with no engaged agents (CRM corrections, item 3).
    localStorage.setItem('kennix.land-sourcing.user.v1', 'ls-neha')
    render(<MemoryRouter initialEntries={['/requirements/KX-LS-2026-000248']}><App/></MemoryRouter>)
    const outreach = screen.getByRole('combobox', { name: /Agent/ })
    const registered = within(outreach).getByRole('group', { name: 'Registered agents' })
    expect(within(registered).getAllByRole('option').length).toBeGreaterThan(5)
    fireEvent.click(screen.getByRole('button', { name: /Add land option/ }))
    const source = screen.getByRole('combobox', { name: /Source agent/ })
    expect(within(source).getAllByRole('option').length).toBeGreaterThan(5)
  })
})
