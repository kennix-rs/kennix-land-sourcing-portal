import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { LocationPincodeFields, type PlaceValue } from '../components/LocationPincodeFields'
import { matchRank, type Place } from '../lib/pincodes'

const madhapur: Place = { name: 'Madhapur', district: 'Hyderabad', state: 'Telangana', pincode: '500081' }
const cyberabad: Place = { name: 'Cyberabad', district: 'Hyderabad', state: 'Telangana', pincode: '500081' }
const otherMadhapur: Place = { name: 'Madhapur', district: 'Nayagarh', state: 'Odisha', pincode: '752078' }

function Harness({ lookup, search, start }: { lookup: (pin: string) => Promise<Place[]>; search: (q: string) => Promise<Place[]>; start?: Partial<PlaceValue> }) {
  const [value, setValue] = useState<PlaceValue>({ location: '', pincode: '', state: '', city: '', ...start })
  return <>
    <LocationPincodeFields value={value} onChange={patch => setValue(current => ({ ...current, ...patch }))} lookupPincode={lookup} searchPlaces={search}/>
    <output data-testid="value">{JSON.stringify(value)}</output>
  </>
}

const current = () => JSON.parse(screen.getByTestId('value').textContent ?? '{}') as PlaceValue

describe('location ↔ pincode (CRM corrections, item 7)', () => {
  it('fills the location, city and state from a pincode and offers its other localities', async () => {
    const lookup = vi.fn(async () => [madhapur, cyberabad])
    render(<Harness lookup={lookup} search={async () => []}/>)
    await act(async () => { fireEvent.change(screen.getByPlaceholderText('6 digits'), { target: { value: '500081' } }) })
    expect(lookup).toHaveBeenCalledWith('500081')
    expect(current()).toEqual({ location: 'Madhapur', pincode: '500081', state: 'Telangana', city: 'Hyderabad' })
    fireEvent.click(screen.getByRole('button', { name: 'Cyberabad' }))
    expect(current().location).toBe('Cyberabad')
  })

  it('offers places for a typed location, the chosen state first, and fills the pincode', async () => {
    vi.useFakeTimers()
    const search = vi.fn(async () => [otherMadhapur, madhapur])
    render(<Harness lookup={async () => []} search={search} start={{ state: 'Telangana' }}/>)
    fireEvent.change(screen.getByPlaceholderText(/Area or locality/), { target: { value: 'Madhapur' } })
    await act(async () => { await vi.advanceTimersByTimeAsync(500) })
    vi.useRealTimers()
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveTextContent('Madhapur · Hyderabad, Telangana · 500081')
    fireEvent.click(options[0])
    expect(current()).toEqual({ location: 'Madhapur', pincode: '500081', state: 'Telangana', city: 'Hyderabad' })
  })

  it('says when a pincode is unknown or the look-up is down, and keeps what was typed', async () => {
    const { unmount } = render(<Harness lookup={async () => []} search={async () => []}/>)
    await act(async () => { fireEvent.change(screen.getByPlaceholderText('6 digits'), { target: { value: '123456' } }) })
    expect(screen.getByText('No post office found for 123456; check the pincode.')).toBeInTheDocument()
    unmount()
    render(<Harness lookup={async () => { throw new Error('down') }} search={async () => []} start={{ location: 'Plot 12' }}/>)
    await act(async () => { fireEvent.change(screen.getByPlaceholderText('6 digits'), { target: { value: '500081' } }) })
    expect(screen.getByText("Pincode look-up isn't available right now; type the details instead.")).toBeInTheDocument()
    expect(current()).toMatchObject({ location: 'Plot 12', pincode: '500081' })
  })
})

describe('place ranking', () => {
  it('puts the typed name before places that only contain it', () => {
    const names = ['Boduppal', 'Chinnauppal', 'Uppalapadu', 'Uppal (K.V.Rangareddy)', 'Old Uppal Road', 'Uppal']
    const ranked = [...names].sort((a, b) => matchRank(a, 'uppal') - matchRank(b, 'uppal'))
    expect(ranked).toEqual(['Uppal (K.V.Rangareddy)', 'Uppal', 'Uppalapadu', 'Old Uppal Road', 'Boduppal', 'Chinnauppal'])
  })
})
