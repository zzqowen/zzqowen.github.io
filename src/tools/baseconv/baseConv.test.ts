import { describe, expect, it } from 'vitest'
import { convertAll, fromDecimal, toDecimal } from './baseConv'

describe('进制转换纯函数', () => {
  it('十进制转二/八/十六进制', () => {
    expect(fromDecimal(255, 16)).toBe('FF')
    expect(fromDecimal(255, 8)).toBe('377')
    expect(fromDecimal(255, 2)).toBe('11111111')
    expect(fromDecimal(0, 16)).toBe('0')
  })

  it('支持负数', () => {
    expect(fromDecimal(-255, 16)).toBe('-FF')
    expect(fromDecimal(-1, 2)).toBe('-1')
  })

  it('带小数的十进制转二/十六进制', () => {
    expect(fromDecimal(0.5, 2)).toBe('0.1')
    expect(fromDecimal(0.5, 16)).toBe('0.8')
  })

  it('合法字符串转十进制', () => {
    expect(toDecimal('FF', 16)).toBe(255)
    expect(toDecimal('0xFF', 16)).toBe(255)
    expect(toDecimal('11111111', 2)).toBe(255)
    expect(toDecimal('377', 8)).toBe(255)
    expect(toDecimal('-ff', 16)).toBe(-255)
  })

  it('非法字符返回 null', () => {
    expect(toDecimal('GG', 16)).toBeNull()
    expect(toDecimal('102', 2)).toBeNull()
    expect(toDecimal('', 10)).toBeNull()
    expect(toDecimal('-', 10)).toBeNull()
  })

  it('convertAll 全量转换', () => {
    const result = convertAll('255', 10)
    expect(result.valid).toBe(true)
    expect(result.decimal).toBe(255)
    expect(result.values).toEqual({
      2: '11111111',
      8: '377',
      10: '255',
      16: 'FF',
    })
  })

  it('convertAll 非法输入标记无效', () => {
    const result = convertAll('zz', 16)
    expect(result.valid).toBe(false)
    expect(result.decimal).toBeNull()
    expect(result.error).toBe('invalid')
  })
})
