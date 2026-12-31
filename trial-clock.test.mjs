import test from 'node:test'
import assert from 'node:assert/strict'
import { _internal } from './index.mjs'

const { trialFreeClock } = _internal
const trial = { skuGroupName: '小艺体验版' }
const paid = { skuGroupName: '小艺标准版' }

test('纯体验版免费池按北京时间下月 1 日刷新、月底作废', () => {
  // 2027-01-01 00:30 +08:00（UTC 仍是 2026-12-31）：必须按北京时间取月份
  const now = Date.parse('2026-12-31T16:30:00Z')
  const clock = trialFreeClock({ freePoints: 194.11, totalPoints: 194.11 }, trial, now)
  assert.deepEqual(clock, {
    resetsAt: '2027-01-31T16:00:00.000Z',
    runsOutAt: '2027-01-31T15:59:59.999Z',
    runsOut: 194.11,
  })
})

test('12 月跨年：下月 1 日是 2027-01-01 00:00 +08', () => {
  const now = Date.parse('2026-12-15T00:00:00+08:00')
  const clock = trialFreeClock({ freePoints: 200, totalPoints: 200 }, trial, now)
  assert.equal(clock.resetsAt, '2026-12-31T16:00:00.000Z')
  assert.equal(clock.runsOutAt, '2026-12-31T15:59:59.999Z')
  assert.equal(clock.runsOut, 200)
})

test('混合桶或付费套餐不推导时间，避免给不同有效期的积分套同一周期', () => {
  const now = Date.parse('2027-01-01T00:30:00+08:00')
  assert.equal(trialFreeClock({ freePoints: 100, purchasedPoints: 50, totalPoints: 150 }, trial, now), null)
  assert.equal(trialFreeClock({ freePoints: 200, totalPoints: 200 }, paid, now), null)
  assert.equal(trialFreeClock({}, trial, now), null)
})

test('体验版已用尽（显式 0）仍给出下次刷新与零作废金额', () => {
  const now = Date.parse('2027-01-10T12:00:00+08:00')
  const clock = trialFreeClock({ freePoints: 0, totalPoints: 0 }, trial, now)
  assert.equal(clock.resetsAt, '2027-01-31T16:00:00.000Z')
  assert.equal(clock.runsOut, 0)
})
