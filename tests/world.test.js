import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WorldModel, stations, population, receiver } from '../WorldModel.js'
import { NorthLine } from '../NorthLine.js'
import { Supplies } from '../Rescue.js'

function journey() {
  const stock = new Supplies()
  stock.store('water', 12)
  return new NorthLine(stock, '接力')
}

test('五站的三档预演和逐帧执行一致，预演不提前消耗资源或修改存档', () => {
  for (const i of stations.keys())
    for (const horizon of [15, 30, 60])
      for (const order of [0, 1, 2, 3]) {
        const r = journey(),
          w = r.world
        w.advance(9.25, 4, true)
        w.event(1, 'broadcast')
        const before = r.save(42)
        const forecast = w.predict(i, order, horizon)
        assert.equal(r.save(42), before)
        assert.notEqual(forecast.zones[i], w.zones[i])
        if (order) assert.equal(w.dispatch(i, order, r.stock, r.kit), '')
        for (let t = 0; t < horizon * 32; t++) w.advance(1 / 32)
        assert.deepEqual(w, forecast)
        assert.equal(r.stock.total, 12 - Number(order === 2))
        assert.equal(r.kit.parts, 5 - Number(order === 3))
      }
})

test('风雪沿线移动，气温、失温与未到达站点的状态同步变化', () => {
  const w = new WorldModel()
  const start = w.read(0)
  const remote = w.read(4)
  assert.equal(start.weather, '暴雪')
  w.advance(60)
  assert.notEqual(w.read(0).weather, start.weather)
  assert.notEqual(w.read(4).weather, remote.weather)
  assert.notEqual(w.read(0).temp, start.temp)
  assert.notEqual(w.read(4).chill, remote.chill)
  assert.ok(w.zones.every((z) => z.progress > 0))
  const copy = WorldModel.restore(w)
  for (let t = 0; t < 3600; t++) w.advance(1 / 60)
  copy.advance(60)
  assert.deepEqual(w.zones, copy.zones)
  assert.equal(w.seconds, 120)
  for (const bad of [0, -1, NaN, Infinity]) w.advance(bad)
  assert.equal(w.seconds, 120)
})

test('噪声吸引相邻尸群，沉默后压力回落。奔跑会提高感知与追击速度', () => {
  const w = new WorldModel(),
    quiet = w.predict(1, 0, 15)
  w.advance(15, 1, true)
  assert.ok(w.read(1).senses > quiet.read(1).senses)
  assert.ok(w.read(1).pursuit > quiet.read(1).pursuit)
  assert.ok(w.zones[0].crowd < quiet.zones[0].crowd)
  w.event(1, 'broadcast')
  w.advance(12)
  assert.equal(w.read(1).blocked, '尸群封路')
  const peak = w.zones[1].crowd
  w.event(1, 'silence')
  w.advance(60)
  assert.ok(w.zones[1].crowd < peak)
})

test('暴雪拦住南街队伍，供暖既降低失温也帮助撤离，到时自动结束', () => {
  const r = journey(),
    w = r.world
  w.event(1, 'warning')
  w.advance(15)
  assert.equal(w.read(1).blocked, '风雪避险')
  const progress = w.zones[1].progress
  const cold = w.predict(1, 0, 1)
  assert.equal(cold.zones[1].progress, progress)
  assert.equal(w.dispatch(1, 2, r.stock, r.kit), '')
  assert.ok(w.read(1).chill < cold.read(1).chill)
  const warm = w.predict(1, 0, 30)
  assert.ok(warm.zones[1].progress > cold.predict(1, 0, 29).zones[1].progress)
  assert.equal(warm.read(1).blocked, '')
  w.advance(60)
  assert.equal(w.zones[1].stove, 0)
})

test('诱导使本站减压、邻站封路，不能重复占用同一端点或向反方向发送', () => {
  const r = journey(),
    w = r.world
  const send = (i) => w.dispatch(i, 3, r.stock, r.kit)
  assert.equal(send(4), '')
  assert.equal(receiver(4), 3)
  assert.ok(send(4))
  assert.ok(send(3))
  assert.ok(send(2))
  assert.equal(r.kit.parts, 4)
  assert.deepEqual(w.predict(4, 3), w.predict(4, 0))
  assert.equal(send(0), '')
  assert.ok(send(1))
  w.advance(30)
  assert.equal(w.zones[4].decoy, 0)
  assert.equal(w.read(3).blocked, '尸群封路')
  assert.equal(w.read(1).blocked, '尸群封路')
  assert.ok(w.zones[4].crowd < stations[4].crowd)
  assert.equal(send(3), '')
})

test('一小时高噪声及多次跨站诱导后总压力守恒，数值有界', () => {
  const w = new WorldModel()
  const kit = { parts: 1000 }
  const sum = stations.reduce((n, s) => n + s.crowd, 0)
  for (let t = 0; t < 3600; t++) {
    if (t % 7 === 0) w.dispatch(t % 5, 3, null, kit)
    if (t % 19 === 0) w.noise((t * 3) % 5, 100)
    w.advance(1, 0, true)
    assert.ok(Math.abs(w.zones.reduce((n, z) => n + z.crowd, 0) - sum) < 1e-7)
    assert.ok(
      w.zones.every((z) => [z.crowd, z.heat, z.sound, z.snow, z.progress].every((n) => n >= 0 && n <= 100)),
    )
  }
})

test('队伍自行探路至路口，收到路线后能全部安全撤离，后续救援不重复计数', () => {
  const w = new WorldModel()
  w.advance(900)
  assert.equal(w.safe, 0)
  for (const [i, z] of w.zones.entries()) {
    assert.equal(z.progress, 50)
    assert.equal(w.dispatch(i, 1), '')
    assert.ok(w.dispatch(i, 1))
  }
  w.advance(360)
  assert.equal(w.parties, 5)
  assert.equal(w.safe, population)
  assert.equal(population, 11)
  w.event(2, 'rescue')
  w.event(1, 'broadcast')
  w.advance(60)
  assert.equal(w.safe, 11)
  assert.ok(w.dispatch(2, 1))
})

test('缺少物资、零件、重复供暖和无效指令不会扣费或改变世界', () => {
  const stock = new Supplies(),
    kit = { parts: 0 },
    w = new WorldModel()
  for (const [i, n] of [
    [0, 2],
    [1, 3],
    [5, 1],
    [0, 4],
    [-1, 3],
  ])
    assert.ok(w.dispatch(i, n, stock, kit))
  assert.deepEqual(w, new WorldModel())
  stock.store('water', 3)
  assert.equal(w.dispatch(0, 2, stock, kit), '')
  assert.ok(w.dispatch(0, 2, stock, kit))
  assert.deepEqual([stock.total, kit.parts], [2, 0])
})

test('检查点保留时间余量、诱导、供暖和队伍进度，旧档或损坏的世界可单独回退', () => {
  const r = journey(),
    w = r.world
  r.advance()
  w.dispatch(0, 1, r.stock, r.kit)
  w.dispatch(3, 2, r.stock, r.kit)
  w.dispatch(2, 3, r.stock, r.kit)
  w.advance(13.25, 0, true)
  const saved = r.save()
  const next = NorthLine.restore(saved)
  assert.deepEqual(next.world, w)
  assert.equal(next.kit.parts, 4)
  assert.equal(next.stock.total, 11)
  next.world.advance(23.75)
  w.advance(23.75)
  assert.deepEqual(next.world, w)
  const raw = JSON.parse(saved)
  raw.world.zones[1].stove = -1
  for (const data of [raw, { ...raw, world: undefined }, { ...raw, world: { zones: [] } }]) {
    const restored = NorthLine.restore(JSON.stringify(data))
    assert.deepEqual(restored.world, new WorldModel())
    assert.equal(restored.step, 1)
    assert.equal(restored.stock.total, 11)
  }
})

test('分享物资、切断南街广播、分配供热站电力会改变对应站点', () => {
  const r = journey()
  r.step = r.map.steps.findIndex((s) => s.decision === 'share')
  assert.equal(r.advance(1), 'ok')
  assert.equal(r.world.zones[0].stove, 45)
  r.leg = 1
  r.step = 4
  r.world.event(1, 'broadcast')
  r.advance()
  assert.equal(r.world.zones[1].sound, 0)
  for (const n of [1, 2]) {
    const q = journey()
    q.leg = 2
    q.step = q.map.steps.findIndex((s) => s.decision === 'power')
    q.advance(n)
    assert.equal(
      q.world.zones.every((z) => z.stove > 0),
      n === 1,
    )
    assert.equal(q.world.zones[3].guided, n === 2)
  }
})
