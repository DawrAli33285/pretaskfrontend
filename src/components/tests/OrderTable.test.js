
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import OrderTable from '../OrderTable.vue'

const orders = [
  {
    id: '64b7f0f0f0f0f0f0f0f0f0a1',
    productName: 'Steel Bracket',
    quantity: 250,
    status: 'Pending',
    dueDate: '2027-01-15',
    priorityScore: 42,
  },
  {
    id: '64b7f0f0f0f0f0f0f0f0f0a2',
    productName: 'Copper Wire',
    quantity: 900,
    status: 'In Progress',
    dueDate: '2026-12-20',
    priorityScore: 78,
  },
]

describe('OrderTable', () => {
  it('renders a row for each order', () => {
    const wrapper = mount(OrderTable, { props: { orders } })
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('Steel Bracket')
    expect(rows[1].text()).toContain('In Progress')
  })

  it('emits update-status when Start is clicked', async () => {
    const wrapper = mount(OrderTable, { props: { orders } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('update-status')[0]).toEqual([orders[0].id, 'In Progress'])
  })
})
