import { Arsenal, workshop } from './Arsenal.js'
import { Melee } from './Melee.js'
import * as T from 'three'
import { Instruments } from './Instruments.js'
import { floorAt } from './Footsteps.js'
import { Rendering } from './Rendering.js'
import { SceneSupermarket } from './SceneSupermarket.js'
import { SceneSafehouse } from './SceneSafehouse.js'
import { AudioManager } from './AudioManager.js'
import { assets } from './AssetRegistry.js'
import { ParticleSystem } from './ParticleSystem.js'
import { FieldGuide, guideControls } from './FieldGuide.js'
import { SceneNorth } from './SceneNorth.js'
import { NorthLine } from './NorthLine.js'
import * as north from './NorthPanel.js'
import { Story, extraLogs } from './Story.js'
import { StoryPanel } from './StoryPanel.js'
import { Supplies } from './Rescue.js'
import { SceneDepot } from './SceneDepot.js'
import { loadEffects, loadFlare } from './DepotEffects.js'
import { track, clearTrack, decision } from './DepotHUD.js'
import { move } from './World.js'
import { drawTitle } from './Title.js'

const desktop = window.webkit?.messageHandlers?.gameHost
const $ = (id) => document.getElementById(id)
const canvas = $('viewport'),
  sound = new AudioManager()
const instruments = new Instruments()
let pace = 'still'
let renderer, cam, area, particles, market, home
let state = 'intro',
  paused = false,
  browsing = false,
  drag = false,
  locked = false
let yaw = -0.255,
  pitch = -0.225,
  bob = 0,
  shake = 0,
  clock = 0,
  until = 90,
  cutAt = 0,
  roomPrimed = false
let stock = new Supplies(),
  kit = new Arsenal(),
  draft = 0
const melee = new Melee(
  feedback,
  (v) => (shake = Math.max(shake, v)),
  () => {
    if (state === 'north') record()
  },
)
const combat = () => state === 'north' || (state === 'depot' && depot?.run.live)
function swing(heavy = false) {
  if (!paused && !panel.screen && combat()) melee.begin(kit, heavy)
}
function forgeKey(code) {
  if (['KeyK', 'KeyJ'].includes(code)) {
    panel.close()
    last = performance.now()
    return
  }
  const key = /^(?:Digit|Numpad)([1-6])$/.exec(code)
  if (key) {
    const i = Number(key[1]) - 1
    draft = i < 3 ? 3 * Math.floor(draft / 3) + i : (draft % 3) + 3 * (i - 3)
  } else if (code === 'KeyF') {
    if (!kit.equip(draft))
      return workshop(panel, kit, draft, '还缺 ' + (kit.cost(draft) - kit.parts) + ' 个零件')
    if (state === 'north') record()
    panel.close()
    last = performance.now()
    feedback('已装备　' + kit.spec.name)
    return
  } else return
  workshop(panel, kit, draft)
}
let depot,
  passage,
  called = false,
  radioEnd = 0
const story = new Story()
const panel = new StoryPanel(story, sound)
let receiptEnd = 0,
  displayTotal = 0,
  displayValue = 0,
  feedbackEnd = 0,
  focus
const keys = new Set(),
  player = new T.Vector3(-0.89, 1.6, 6.65),
  dir = new T.Vector3()
const ray = new T.Raycaster(),
  centre = new T.Vector2()
const outline = new T.LineSegments(
  new T.EdgesGeometry(new T.BoxGeometry()),
  new T.LineBasicMaterial({
    color: 0x74e6ff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  }),
)
outline.visible = false
const tips = (...list) =>
  list.map(([key, title]) => '<span><kbd>' + key + '</kbd>' + title + '</span>').join('')
function radio(channel, message, duration = 7) {
  $('channel').textContent = channel
  $('speech').textContent = message
  $('radio').hidden = false
  radioEnd = clock + duration
  sound.radio()
}
function ready() {
  return home.secured && home.drank && home.watched && !home.ending
}
function updateMission() {
  if (state === 'north') return northHUD()
  const common = [
    ['J', '手记'],
    ['M', '声音'],
    ['ESC', '暂停'],
  ]
  if (state === 'depot') {
    const [title, info] = depot.objective()
    $('chapter').textContent = '03  /  第七夜 · B1 应急仓'
    $('objective').textContent = title
    $('progress').textContent = info
    $('deadline').textContent = depot.run.stage === 'run' ? '货梯断电倒计时' : '暴雪第 7 天'
    if (depot.run.stage !== 'run') $('time').textContent = '−36°C'
    $('tips').innerHTML = tips(['F', '交互'], ['左键', '攻击'], ['K', '制作'], ['SHIFT', '冲刺'], ...common)
    return
  }
  const store = state === 'store'
  const [title, description] = store
    ? ['收取 5 组物资', '已收取　' + story.groups + ' / 5　组　·　集齐可得备用电池']
    : home.ending
      ? [story.ending.name + ' · ' + story.ending.title, '看向空处按 F 继续北岸来信，按 R 重玩']
      : !home.secured
        ? ['加固入户防盗门', '门在餐桌右侧的墙上']
        : !home.drank
          ? ['打开一罐冰可乐', '可乐放在火锅左前方']
          : !home.watched
            ? ['查看楼道监控', '窗边书桌　/　空格放大门贴取证']
            : !story.route
              ? ['第七夜 · 两个来电', '对准收音机或空处按 F 接听']
              : ['救出十二楼的小满', '看向空处按 F 下楼' + (story.order ? '' : '　·　可先查监控门贴')]
  $('chapter').textContent = store
    ? '01  /  惠万家生活超市'
    : home.ending
      ? '04  /  第八天 · 滨江雅苑'
      : ready()
        ? '02  /  第七夜 · 1402'
        : '02  /  第三天 · 1402'
  $('objective').textContent = title
  $('progress').textContent = description
  const actions = [['F', '交互'], ['R', '重玩'], ...common]
  actions.unshift(['K', '武器制作'])
  if (!home.ending && !story.kit) actions.unshift(['B', '货架整备'])
  if (home.ending) actions.unshift(['G', '北岸来信'])
  if (ready() && !browsing) {
    actions.unshift(story.route ? ['G', '前往 B1'] : ['Q', '接听'])
    if (!called) {
      called = true
      $('deadline').textContent = '暴雪第 7 天'
      $('time').textContent = '−36°C'
      home.nightCall()
      radio('FM 87.6   /   四天后 · 23:40', '“遥遥姐，开门。”　上一世，害死我的声音又响了。', 12)
    }
  }
  $('tips').innerHTML = store ? tips(['T', '跳至末日'], ...common) : tips(...actions)
}

function openPanel(show) {
  keys.clear()
  drag = false
  highlight(null)
  show()
}
function handlePanel(code) {
  const previous = panel.screen
  if (previous === 'packing') {
    if (['KeyB', 'KeyJ'].includes(code)) panel.close()
    else if (/^(Digit|Numpad)[123]$/.test(code)) {
      const option = Number(code.at(-1))
      if (story.prepare(stock, option)) {
        panel.close()
        sound.collect()
        feedback(
          option === 1
            ? '装好护板　/　地下仓体力 +1'
            : option === 2
              ? '备好电池　/　货梯供电 +6 秒'
              : '强光电容已装好　/　地下仓按 Q 震慑 1 次',
        )
      } else feedback('物资不足')
    }
  } else panel.input(code)
  if (panel.screen) return
  last = performance.now()
  if (previous === 'call' && story.route) {
    home.finishCall()
    radio(
      '12 F　/　老周',
      story.delay
        ? '“我把副闸落下了，能多挡五秒。取药后别回头！”'
        : '“录音柜接上了。把电芯装进配电柜，你就能听见她当时说了什么。”',
      10,
    )
  }
  if (previous === 'original') feedback('原带已备份　/　按铭牌顺序合闸')
  if (browsing) monitorTips()
  else updateMission()
}
function chapterCut(destination) {
  melee.reset()
  passage = destination
  state = 'passage'
  keys.clear()
  highlight(null)
  clearTrack()
  $('decision').hidden = true
  $('radio').hidden = true
  $('hud').hidden = true
  $('feedback').style.opacity = 0
  $('feedback').textContent = ''
  const down = destination === 'depot'
  $('line').textContent = down
    ? '上一世，我没熬过这晚。'
    : story.ending.name === '回声'
      ? '第七秒，楼道静了。'
      : '我看见了第八天的太阳。'
  $('place').textContent = down
    ? '第七夜　 / 　沿检修梯下到 B1，给货梯送电'
    : depot.run.aided
      ? '06:12　 / 　货梯在十二楼停了十秒'
      : '06:12　 / 　货梯直达十四楼'
  $('cut').classList.add('show')
  cutAt = clock
  sound.ambience()
  if (!down) {
    sound.dawn()
    return
  }
  sound.radio()
  Promise.all([assets.preloadDepot(), loadEffects()])
    .then(([, maps]) => {
      depot = new SceneDepot(renderer.env, stock, sound, maps, feedback, (v) => (shake = v), story)
      canvas.dataset.models = [...assets.loaded.keys()].sort().join(', ')
      canvas.dataset.effects = maps.filter((map) => map.image?.width).length
    })
    .catch((err) => {
      console.error(err)
      $('line').textContent = '地下仓载入失败'
      $('place').textContent = '按 R 返回标题画面'
      passage = 'error'
    })
}
function arrival() {
  if ((passage === 'depot' && !depot) || passage === 'error' || clock - cutAt < 2.82) return
  if (market) {
    market.floor.dispose()
    market = null
  }
  if (passage === 'depot') {
    area = depot
    state = 'depot'
    yaw = 0
    pitch = -0.102
    player.set(0, 1.58, 5.289)
    renderer.gl.toneMappingExposure = 1.146
    $('hud').classList.add('depot')
    radio(
      '12 F   /   老周',
      story.direct
        ? '“1402，小满高烧。闸门左边有药，帮我们十二个人留点吃的。合闸就得跑！”'
        : '“闸门左边有药。我们这儿连小满一共十二个人。冷柜一亮就赶紧跑！”',
      9,
    )
  } else {
    area = home
    state = 'room'
    home.dawn(story.ending.name)
    displayValue = stock.value
    displayTotal = stock.total
    depot.mirror.dispose()
    depot = null
    yaw = -0.042
    pitch = -0.203
    player.set(-0.073, 1.55, 1.63)
    renderer.gl.toneMappingExposure = 1.044
    $('hud').classList.remove('depot')
    $('deadline').textContent = '暴雪第 8 天'
    $('time').textContent = '−19°C'
  }
  particles = area.particles
  area.scene.add(outline)
  keys.clear()
  $('hud').hidden = false
  $('cut').classList.remove('show')
  updateMission()
  if (story.ending) openPanel(() => panel.epilogue())
  last = performance.now()
}
let run,
  guide,
  saved = false
const saveKey = 'cold-front.north.17'
let checkpoint
try {
  checkpoint = NorthLine.restore(desktop ? window.northSave : localStorage.getItem(saveKey))
} catch {}
if (checkpoint) {
  $('continueNorth').hidden = false
  $('continueNorth').textContent =
    '继续北岸来信　/　第 ' + checkpoint.map.day + ' 天 · ' + checkpoint.map.place + '　→'
}
function record() {
  try {
    const data = run.save()
    if (desktop) desktop.postMessage('saveNorth:' + data)
    else localStorage.setItem(saveKey, data)
    saved = true
  } catch {
    saved = false
  }
}
function title() {
  desktop?.postMessage('unlock')
  location.reload()
}
$('returnTitle').onclick = title
$('continueNorth').onclick = () => enter('continue')
$('north').onclick = () => enter('north')
guideControls(
  () => {
    state = 'guide'
    guide ??= new FieldGuide(renderer.env)
    return guide
  },
  () => {
    state = 'intro'
    cam.rotation.order = 'YXZ'
  },
)
function northHUD() {
  const { map, current } = run
  $('chapter').textContent = 'Ⅱ　/　' + map.place + '　·　' + map.title
  $('objective').textContent = current.verb
  $('progress').textContent =
    current.name + '　' + (run.step + 1) + ' / 6　　信件 ' + run.letters.length + ' / 5'
  $('deadline').textContent = '暴雪第 ' + map.day + ' 天'
  $('time').textContent = (map.temp < 0 ? '−' : '+') + Math.abs(map.temp) + '°C'
  $('tips').innerHTML = tips(
    ['C', '轻走'],
    ['R', '投罐'],
    ['空格', '推挡'],
    ['F', '交互'],
    ['左键', '攻击'],
    ['K', '制作'],
    ['Q', '闪光'],
    ['H', '进食'],
    ['J', '手记'],
    ['SHIFT', '冲刺'],
  )
}
function setNorthStart() {
  player.set(0, 1.58, 14.68)
  yaw = 0
  pitch = -0.074
  shake = 0
  keys.clear()
  highlight(null)
}
function travel() {
  melee.reset()
  state = 'travel'
  $('hud').hidden = $('radio').hidden = true
  $('feedback').style.opacity = 0
  clearTrack()
  keys.clear()
  highlight(null)
  $('line').textContent = run.map.title
  $('place').textContent = '北岸来信　 / 　第 ' + run.map.day + ' 天　 · 　' + run.map.place
  $('cut').classList.add('show')
  cutAt = clock
  passage = 'north'
  sound.radio()
}
function startNorth(resume = false) {
  if (panel.screen) panel.close()
  if (resume && checkpoint) {
    run = checkpoint
    kit = run.kit
    stock = run.stock
    saved = true
  } else {
    if (!story.ending) stock.store('water', 12)
    run = new NorthLine(stock, story.ending?.name ?? '接力')
    run.kit = kit
  }
  displayTotal = stock.total
  displayValue = stock.value
  sound.ambience()
  travel()
  passage = 'loading'
  assets
    .preloadDepot()
    .then(() => {
      canvas.dataset.models = [...assets.loaded.keys()].sort().join(', ')
      passage = resume ? 'resume' : 'north'
    })
    .catch((err) => {
      console.error(err)
      $('line').textContent = '北岸场景载入失败'
      $('place').textContent = '按 R 返回标题'
      passage = 'error'
    })
}
function arriveNorth() {
  if (!['resume', 'north'].includes(passage) || clock - cutAt < 1.65) return
  if (market) {
    market.floor.dispose()
    market = null
  }
  if (area instanceof SceneNorth) area.retire()
  const resuming = passage === 'resume'
  area = new SceneNorth(renderer.env, run, sound)
  particles = area.particles
  area.scene.add(outline)
  state = 'north'
  setNorthStart()
  renderer.gl.toneMappingExposure = 1.11
  $('cut').classList.remove('show')
  $('hud').classList.remove('watch', 'depot')
  $('hud').classList.add('north')
  $('health').hidden = $('radar').hidden = $('aim').hidden = $('returnTitle').hidden = false
  northHUD()
  openPanel(() => north.brief(panel, run, resuming))
  last = performance.now()
}
function useNorth(n = 0, field = false) {
  if (!field && !n && focus?.index === 7) {
    const arch = run.findArchive()
    if (arch) {
      sound.collect(1)
      area.warmth = Math.min(100, area.warmth + 25)
      radio(arch.title + '　/　物资 +3 · 回温', arch.text, 12)
      area.refresh()
      highlight(null)
      northHUD()
      record()
    }
    return
  }
  if (!field && !n && focus?.index === 6) {
    if (run.findLetter()) {
      sound.collect(1)
      radio('遗失的信　/　物资 +6', run.map.note, 11)
      area.refresh()
      highlight(null)
      northHUD()
      record()
    }
    return
  }
  const s = run.current
  if (!n && run.platform && !area.onTrain) {
    area.protect()
    highlight(null)
    radio('北岸站  /  周岚', '“转身守住车门！两波追兵都要挡下来。用闪光器，再挥刀！”')
    return
  }
  if (!n && (s.puzzle || s.decision)) {
    if (s.puzzle && run.leg) return openPanel(() => instruments.open(panel, run))
    return openPanel(() => north.inquiry(panel, run))
  }
  let result = run.advance(n)
  // Receive short radio clues on the move, without a detour to another desk.
  let relay = ''
  if (
    result === 'ok' &&
    ((run.leg === 1 && run.step === 2) || ([3, 4].includes(run.leg) && run.step === 3))
  ) {
    relay = '　' + run.current.message
    result = run.advance()
  }
  if (['more', 'wrong', 'locked'].includes(result)) {
    return north.inquiry(
      panel,
      run,
      result === 'more'
        ? '已接通，选择下一路。'
        : result === 'wrong'
          ? '顺序不对，线路已重置。'
          : '条件还未满足，可按 J 返回探索。',
    )
  }
  panel.close()
  highlight(null)
  keys.clear()
  last = performance.now()
  if (result === 'end') {
    sound.dawn()
    return openPanel(() => north.finish(panel, run))
  }
  record()
  if (result === 'travel') {
    travel()
    return
  }
  area.task.fill = 0
  if (run.gave && s.decision === 'share') area.hearts++
  if (s.loot) sound.collect(1)
  const echo = s.decision
    ? s.decision === 'share'
      ? run.gave
        ? '门外的四份已经留好。推车被悄悄推了回来，里面多了一块护板。'
        : '我把吃的装回包里。门外的脚步声渐渐远了。'
      : run.heat
        ? '热水流向列车，行李车厢的车门开始解冻。'
        : '屋顶有电了。我的闪光器接进中继网，充电更快了。'
    : s.message
  area.refresh()
  northHUD()
  radio((s.decision ? '林遥' : s.speaker) + (s.loot ? '　 /　物资 +6' : ''), echo + relay, relay ? 13 : 9)
}
function northKey(code) {
  const view = panel.screen
  const n = Number(/^(Digit|Numpad)([123])$/.exec(code)?.[2])
  const accept = ['Space', 'Enter', 'NumpadEnter', 'KeyF'].includes(code)
  if (view) {
    if (code === 'ArrowDown' || code === 'ArrowUp') $('story').scrollTop += code === 'ArrowDown' ? 84 : -84
    if (view === 'instrument') {
      if (code === 'KeyJ') {
        panel.close()
        last = performance.now()
        return
      }
      if (instruments.press(code)) return useNorth(instruments.op)
      return
    }
    if (view === 'final') {
      if (code === 'KeyR') return title()
      if (code === 'KeyJ') {
        run = NorthLine.restore(beforeFinal)
        stock = run.stock
        area.run = run
        kit = run.kit
        return north.inquiry(panel, run)
      }
      return
    }
    if (view === 'down') {
      if (code !== 'KeyF') return
      setNorthStart()
      area.reset()
      melee.reset()
      northHUD()
    } else if (view === 'choice' || view === 'puzzle') {
      if (n) {
        if (run.current.decision === 'final') beforeFinal = run.save()
        return useNorth(n)
      }
      if (code !== 'KeyJ') return
      run.digits = ''
    } else if (view === 'fieldlog' && code === 'KeyL') return north.letters(panel, run)
    else if (view === 'letters' && code === 'KeyJ') return north.journal(panel, run, saved)
    else if (!accept && code !== 'KeyJ') return
    panel.close()
    last = performance.now()
    return
  }
  if (code === 'KeyJ') return openPanel(() => north.journal(panel, run, saved))
  if (code === 'KeyR') return feedback(area.throwCan(player, cam))
  if (code === 'Space') return feedback(melee.attack ? '挥击后再推挡' : area.push(player, cam))
  if (code === 'KeyQ') {
    feedback(area.burst(player) ? '已闪光　/　仅影响无遮挡的近处感染者' : '闪光器充能中')
    return
  }
  if (code === 'KeyV') return feedback(area.pulseScan(player))
  if (code === 'KeyX') {
    const msg = area.warmDrink()
    if (msg.startsWith('物资')) record()
    return feedback(msg)
  }
  if (code === 'KeyH') {
    if (area.hearts >= run.capacity) return feedback('体力已满')
    if (!stock.spend(1)) return feedback('物资不足　/　寻找金色补给点')
    area.hearts++
    sound.openCan()
    record()
    return feedback('物资 −1　/　体力 +1')
  }
  if (code === 'KeyF') {
    if (focus?.index >= 6) return useNorth()
    if (area.task.divert) return feedback(area.throwCan(player, cam))
    if (area.task.repair) {
      if (player.distanceTo(area.task.marker.center) > kit.spec.reach + 0.05)
        return feedback('靠近发光阀门再按 F 敲击')
      return swing()
    }
    if (area.task.tune || area.task.carry) {
      keys.add(code)
      return
    }
    if (focus) return useNorth()
  }
  keys.add(code)
}
let beforeFinal

function depotDecision() {
  keys.clear()
  highlight(null)
  $('hud').hidden = true
  decision(depot.run, story)
}
function choose(e) {
  const r = depot.run
  if (r.stage === 'down' && e.code === 'KeyF') {
    r.retry()
    melee.reset()
    for (const e of depot.enemies) e.reset()
    player.set(1.54, 1.58, 1.193)
    yaw = -0.455
    pitch = -0.09
    keys.clear()
    depot.refresh()
    $('decision').hidden = true
    $('hud').hidden = false
    if (!depot.delay) sound.releaseGate()
    updateMission()
  } else if (r.stage === 'choice' && /^(Digit|Numpad)[123]$/.test(e.code)) {
    if (story.resolve(r, Number(e.code.at(-1)))) chapterCut('home')
    else sound.relay(false)
  }
}

function feedback(s) {
  $('feedback').textContent = s
  $('feedback').style.opacity = '1'
  feedbackEnd = clock + 2.25
}
function toggleMute() {
  const muted = sound.mute()
  $('sound').classList.toggle('muted', muted)
  $('sound').setAttribute('aria-label', muted ? '开启声音' : '静音')
  if (state !== 'intro') feedback(muted ? '已静音' : '声音已开启')
}
$('sound').onclick = toggleMute
$('screen').onclick = async () => {
  if (desktop) return desktop.postMessage('fullScreen')
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('screen').hidden = true
  }
}
function look(dx, dy) {
  if (
    paused ||
    panel.screen ||
    browsing ||
    !['store', 'room', 'depot', 'north'].includes(state) ||
    (state === 'depot' && !depot.run.live)
  )
    return
  yaw -= dx * 0.00223
  pitch = T.MathUtils.clamp(pitch - dy * 0.00223, -1.43, 1.4)
}
function pause() {
  if (paused || state === 'intro' || state === 'guide') return
  paused = true
  keys.clear()
  drag = false
  $('pause').hidden = false
  $('hud').hidden = true
  sound.ctx?.suspend().catch(() => {})
  if (desktop) desktop.postMessage('unlock')
  if (document.pointerLockElement) document.exitPointerLock()
}
function enter(direct = false) {
  sound.unlock()
  last = performance.now()
  if (state === 'intro') {
    state = 'store'
    $('intro').hidden = true
    story.direct = direct === true
    if (direct === 'north' || direct === 'continue') startNorth(direct === 'continue')
    else if (direct) chapterCut('depot')
    else updateMission()
  }
  $('pause').hidden = true
  $('hud').hidden = ['cut', 'passage', 'travel'].includes(state) || !$('decision').hidden || !!panel.screen
  paused = false
  if (desktop) return desktop.postMessage('lock')
  try {
    const pending = canvas.requestPointerLock()
    pending?.catch(() => {
      if (!locked) feedback('按住鼠标左键拖动视角')
    })
  } catch {
    feedback('按住鼠标左键拖动视角')
  }
}
if (desktop) {
  window.desktopKey = (code, down) => {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, cancelable: true }))
  }
  window.desktopMove = look
  window.desktopPause = pause
  window.desktopDrag = () => feedback('按住鼠标左键拖动视角')
}
$('sequel').onclick = () => enter(true)
$('play').onclick = () => enter()
$('resume').onclick = () => enter()
document.addEventListener('pointerlockchange', () => {
  const hadLock = locked
  locked = document.pointerLockElement === canvas
  if (hadLock && !locked) pause()
})
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
document.addEventListener('mousemove', (e) => {
  if (locked || drag) look(e.movementX, e.movementY)
})
let clickStart
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onmousedown = (e) => {
  if (![0, 2].includes(e.button)) return
  drag = e.button === 0
  if (locked || desktop || e.button === 2) swing(e.button === 2)
  else if (combat() && !panel.screen) clickStart = [e.clientX, e.clientY]
}
window.onmouseup = (e) => {
  if (clickStart && e.button === 0 && Math.hypot(e.clientX - clickStart[0], e.clientY - clickStart[1]) < 5)
    swing()
  clickStart = null
  drag = false
}
function transition() {
  if (state !== 'store') return
  until = 0
  state = 'cut'
  $('receipt').hidden = $('radio').hidden = true
  if (story.bonus) {
    $('line').textContent = '五组到手。箱底还有一块备用电池。'
    $('place').textContent = '货梯续航 +8 秒　 / 　三天后　滨江雅苑 1402'
  } else if (story.bill) {
    $('line').textContent = '周爷爷买了十二只喇叭。'
    $('place').textContent = '三天后　 / 　滨江雅苑　1402 室'
  }
  cutAt = clock
  $('time').textContent = '00:00:00'
  sound.siren()
  highlight(null)
  keys.clear()
}
function switchScene() {
  state = 'room'
  area = home
  particles = home.particles
  area.scene.add(outline)
  market.floor.dispose()
  market = null
  player.set(-0.073, 1.55, 1.63)
  pitch = -0.268
  yaw = -0.042
  renderer.gl.toneMappingExposure = 1.1
  sound.ambience()
  radio('1402   /   林遥', '贺川发来一条消息。“老婆，钥匙丢了。这几天别把门反锁。”', 8)
  $('deadline').textContent = '暴雪第 3 天'
  $('time').textContent = '−48°C'
  updateMission()
  $('cut').classList.remove('show')
  $('hud').hidden = paused
}
function interact() {
  if (!focus) return
  if (state === 'store') {
    const item = focus
    if (item.kind === 'marketLog') {
      story.marketLog = true
      stock.store('water', 4)
      item.group.visible = false
      market.targets = market.targets.filter((t) => t !== item)
      sound.collect(story.groups + 1)
      radio(extraLogs.marketLog.title + '　/　已收录手记 J', extraLogs.marketLog.text, 11)
      feedback('＋ 应急锁箱物资 × 4　/　发现值班日志')
      updateMission()
      highlight(null)
      return
    }
    particles.absorb(item.hit, cam)
    item.collect()
    story.groups++
    stock.store(item.kind, item.items)
    sound.collect(story.groups)
    if (story.groups === 1) {
      $('receipt').hidden = false
      receiptEnd = clock + 8
      radio('线索 01   /   小票已夹入手记 J', '小满的爷爷订了十二只播音器。上一世，我门外那只也是他买的？', 8)
    }
    feedback('＋ ' + item.label + '  × ' + item.items)
    updateMission()
    highlight(null)
    if (story.groups >= 5) transition()
  } else if (state === 'depot') {
    const before = depot.run.stage
    depot.use(focus, cam)
    highlight(null)
    if (before === 'connect' && depot.run.stage === 'switch' && story.route === 'archive') {
      $('radio').hidden = true
      openPanel(() => panel.archive())
    }
    if (before === 'switch' && depot.run.stage === 'run') $('radio').hidden = true
    if (!depot.run.live) depotDecision()
    else updateMission()
  } else if (state === 'room') {
    const label = focus.label
    if (label === '1402 短波电台') {
      return openPanel(() => panel.radioTuner(0))
    }
    if (label === '收音机') {
      if (home.ending) return startNorth()
      if (ready() && story.route) return chapterCut('depot')
      if (ready() && !story.route) return openPanel(() => panel.call())
      return feedback('FM 87.6　/　加固、开罐、查监控后接听')
    }
    focus.act()
    browsing = Boolean(home.browsing)
    if (label === '冰可乐')
      radio('1402   /   林遥', '小满最爱拿拉环给我做戒指。她说，贺叔叔送的那枚太松，戴不住。')
    if (label === '入户防盗门')
      radio('1402   /   林遥', '我换了锁。上一世，我出去找小满，背后有人把门反锁了。')
    if (browsing) $('radio').hidden = true
    updateMission()
    highlight(null)
  }
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  // Consume repeats before returning, so holding a key won't invoke browser
  // shortcuts, scroll the page or trigger a focused button in play.
  if (
    /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow.+)$/.test(e.code) ||
    (state !== 'intro' && !paused && ['Space', 'Enter', 'NumpadEnter', 'Escape'].includes(e.code))
  )
    e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyM') {
    toggleMute()
    return
  }
  if (state === 'intro' || state === 'guide' || paused) return
  if (e.code === 'Escape') return pause()
  if (panel.screen === 'forge') return forgeKey(e.code)
  if (!panel.screen && !browsing && (combat() || state === 'room') && e.code === 'KeyK') {
    if (melee.attack) return feedback('收势后再制作')
    draft = kit.selected
    return openPanel(() => workshop(panel, kit, draft))
  }
  if (!panel.screen && combat() && e.code === 'KeyZ') return swing(true)
  if (state === 'north') {
    e.preventDefault()
    return northKey(e.code)
  }
  if (
    state === 'room' &&
    !browsing &&
    home.ending &&
    e.code === 'KeyG' &&
    (!panel.screen || panel.screen === 'ending')
  )
    return startNorth()
  if (panel.screen && !(panel.screen === 'ending' && e.code === 'KeyR')) {
    e.preventDefault()
    return handlePanel(e.code)
  }
  if (e.code === 'KeyR' && (state === 'room' || passage === 'error')) {
    desktop?.postMessage('unlock')
    return location.reload()
  }
  if (state === 'passage' || state === 'cut' || state === 'travel') return
  if (state === 'depot' && !depot.run.live) return choose(e)
  if (e.code === 'KeyJ')
    return openPanel(() => panel.journal($('objective').textContent, $('progress').textContent))
  if (state === 'room' && !browsing && !home.ending && e.code === 'KeyB')
    return openPanel(() => panel.packing(stock))
  keys.add(e.code)
  if (state === 'depot' && e.code === 'KeyQ') {
    if (depot?.flashStun(player)) return feedback('强光电容放电　/　感染者定身 3.5 秒！')
    return feedback(story.hasFlash ? '强光电容已耗尽' : '未携带强光电容（可在 1402 按 B 改装）')
  }
  if (state === 'depot' && focus && e.code === 'KeyF') return interact()
  if (state === 'room' && !browsing && ready()) {
    if (!story.route && ['KeyQ', 'KeyG'].includes(e.code)) return openPanel(() => panel.call())
    if (story.route && e.code === 'KeyG') return chapterCut('depot')
  }
  if (e.code === 'KeyT') transition()
  if (e.code === 'KeyF' && state === 'store') interact()
  if (browsing && e.code === 'Space') {
    home.inspect = !home.inspect
    if (home.inspect && !story.order && !home.ending) {
      story.order = true
    }
    monitorTips()
    e.preventDefault()
  }
  if (e.code === 'KeyF' && state === 'room') {
    if (browsing) {
      home.browsing = browsing = false
      if (story.order && !home.ending) feedback('调拨单已存入 J 手记　/　签收人是贺川')
      highlight(null)
      updateMission()
    } else if (focus) interact()
    else if (home.ending) startNorth()
    else if (ready()) {
      if (story.route) chapterCut('depot')
      else openPanel(() => panel.call())
    }
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function highlight(target) {
  focus = target
  $('prompt').hidden = !focus
  $('aim').classList.toggle('active', !!focus)
  outline.visible = !!target
  if (!target) return
  $('subject').textContent = target.label
  $('verb').textContent = target.verb
  $('key').textContent = target.key
  target.hit.matrixWorld.decompose(outline.position, outline.quaternion, outline.scale)
  outline.scale.multiplyScalar(1.009)
}
function aim() {
  cam.updateMatrixWorld()
  ray.setFromCamera(centre, cam)
  ray.far = state === 'store' ? 4.8 : state === 'depot' ? 3.32 : 3.95
  const hits = ray.intersectObjects(
    area.targets.filter((t) => !t.face || ray.ray.direction.dot(t.face) < -0.08).map((t) => t.hit),
    false,
  )
  const next = area.targets.find((t) => t.hit === hits[0]?.object) || null
  if (next !== focus) highlight(next)
}
const priceFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
function writeHud(id, content) {
  if ($(id).textContent !== content) $(id).textContent = content
}
function updateHud(dt) {
  const lerp = 1 - Math.exp(-10 * dt)
  displayTotal = T.MathUtils.lerp(displayTotal, stock.total, lerp)
  displayValue = T.MathUtils.lerp(displayValue, stock.value, lerp)
  writeHud('total', Math.round(displayTotal).toLocaleString('zh-CN'))
  writeHud('value', priceFormat.format(displayValue))
  if (state === 'store') {
    const s = Math.ceil(until)
    writeHud('time', '00:0' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'))
  }
  if (clock > receiptEnd && !$('receipt').hidden) $('receipt').hidden = true
  if (clock > radioEnd && !$('radio').hidden) $('radio').hidden = true
  if (state === 'depot' && depot.run.stage === 'run')
    writeHud('time', '00:' + String(Math.ceil(depot.run.left)).padStart(2, '0'))
  if (feedbackEnd && clock > feedbackEnd) {
    $('feedback').style.opacity = '0'
    feedbackEnd = 0
  }
}
function monitorTips() {
  $('tips').innerHTML = tips(
    ['F', '离开监控'],
    ['SPACE', home.inspect ? '查看楼道' : '放大门贴'],
    ['J', home.inspect && story.order ? '调拨单已存入手记' : '手记'],
  )
}
function camera(dt) {
  if (state === 'intro') {
    const narrow = cam.aspect < 1
    cam.position.set(narrow ? -0.69 : -1.77, 1.39 + Math.sin(clock * 0.4) * 0.014, 6.72)
    cam.rotation.set(
      narrow ? 0.028 : -0.076,
      narrow ? -0.139 : -0.119 + Math.sin(clock * 0.19) * 0.012,
      0.012,
    )
    cam.fov = narrow ? 78 : 59
  } else if (browsing) {
    home.monitorView(cam)
    $('aim').hidden = true
    $('prompt').hidden = true
    if (!$('hud').classList.contains('watch')) monitorTips()
    $('hud').classList.add('watch')
  } else {
    if ($('aim').hidden) {
      $('aim').hidden = false
      $('hud').classList.remove('watch')
      updateMission()
    }
    cam.fov = 68
    const key = (k) => +keys.has('Key' + k)
    dir.set(key('D') - key('A'), 0, key('S') - key('W')).normalize()
    const sprint =
      (state === 'depot' || state === 'north') && (keys.has('ShiftLeft') || keys.has('ShiftRight'))
    const quiet = state === 'north' && keys.has('KeyC')
    const oldX = player.x,
      oldZ = player.z
    if (state !== 'cut')
      move(
        area,
        player,
        dir
          .applyAxisAngle(T.Object3D.DEFAULT_UP, yaw)
          .multiplyScalar(
            dt * (quiet ? 1.34 : sprint ? 4.66 : 2.77) * (state === 'north' ? area.coldFactor : 1),
          ),
      )
    const metres = Math.hypot(player.x - oldX, player.z - oldZ)
    const moving = metres > 0.0001
    pace = !moving ? 'still' : quiet ? 'quiet' : sprint ? 'run' : 'walk'
    sound.walk(metres, floorAt(state, run?.leg, player.x, player.z), pace)
    bob += moving ? (metres * Math.PI) / (quiet ? 0.77 : sprint ? 1.42 : 1.18) : dt * 1.84
    cam.position.copy(player)
    cam.position.y += Math.sin(bob) * (moving ? (quiet ? 0.009 : 0.023) : 0.007)
    cam.rotation.set(
      pitch + shake * (Math.random() - 0.5),
      yaw + shake * (Math.random() - 0.5),
      Math.cos(bob * 0.5) * (moving ? 0.005 : 0.0014),
    )
  }
  cam.updateProjectionMatrix()
  shake *= Math.exp(-10 * dt)
}
let last = 0,
  decisionRender = 0
function frame(now) {
  requestAnimationFrame(frame)
  // The title screen has only a slow camera drift.
  if (state === 'intro' && now !== last && now - last < 31) return
  const elapsed = Math.max(0, (now - last) / 1000),
    dt = Math.min(0.065, elapsed)
  last = now
  if (paused) return
  if (panel.screen === 'instrument') instruments.update(dt)
  if (panel.screen) return
  clock += state === 'cut' ? Math.min(elapsed, 0.25) : dt
  if (state === 'guide') {
    renderer.adapt(guide.scene, elapsed)
    guide.update(cam, dt)
    renderer.draw(guide.scene, clock)
    return
  }
  if (state === 'travel') {
    arriveNorth()
    if (state === 'travel') return
  }
  if (state === 'passage') {
    arrival()
    if (state === 'passage') return
  }
  if (state === 'depot' && !depot.run.live) {
    if (now >= decisionRender) {
      renderer.draw(area.scene, clock)
      decisionRender = now + 90
    }
    return
  }
  if (state === 'store') {
    until -= elapsed
    if (until <= 0) transition()
  }
  if (state === 'cut') {
    if (clock - cutAt > 0.63) {
      $('cut').classList.add('show')
      $('hud').hidden = true
    }
    if (clock - cutAt > 3.92) switchScene()
    else if (clock - cutAt > 1.68) {
      // Prime the monitor, lighting and window reflection beneath the opaque cut.
      // Keep the countdown and impact clocks independent of the GPU warmup.
      if (!roomPrimed && getComputedStyle($('cut')).opacity === '1') {
        cam.position.set(-0.073, 1.55, 1.63)
        cam.rotation.set(-0.268, -0.042, 0)
        home.surveillance.update(0, renderer.gl, () => {}, false, false)
        renderer.draw(home.scene, clock)
        roomPrimed = true
      }
      if (roomPrimed) return
    }
  }
  renderer.adapt(area.scene, elapsed)
  camera(dt)
  if (state === 'north') {
    area.update(dt, player, cam, pace, keys.has('KeyF'))
    if (area.hearts > 0 && area.task.ready) {
      area.task.ready = false
      useNorth(0, true)
    }
    if (area.hearts <= 0) openPanel(() => north.down(panel, run, area.expired))
    else if (!panel.screen) {
      const next = area.near(player)
      if (next !== focus) highlight(next)
    }
  }
  if (state === 'room') home.update(dt, clock, player, renderer.gl)
  if (state === 'depot') {
    depot.update(dt, player, cam)
    if (!depot.run.live) depotDecision()
    else {
      aim()
      track(depot, cam, focus)
    }
  }
  if ((state === 'room' || state === 'store') && !browsing) aim()
  if (combat() && !panel.screen) melee.update(area, player, cam, kit, dt, clock)
  if (state !== 'intro') updateHud(dt)
  area.dust?.(clock)
  particles.update(dt)
  renderer.draw(area.scene, clock)
}
async function init() {
  const report = (detail) => window.dispatchEvent(new CustomEvent('gameInit', { detail }))
  report('initialising')
  drawTitle($('title'))
  $('loading').textContent = '正在载入本地模型…'
  await assets.preload()
  const ids = [...assets.loaded.keys()].sort().join(', ')
  report('local models: ' + ids)
  canvas.dataset.models = ids
  $('loading').textContent = '正在布置超市…'
  renderer = new Rendering(canvas)
  window.addEventListener('resize', () => {
    if (panel.screen) renderer.draw(area.scene, clock)
  })
  report('WebGL')
  cam = renderer.camera
  area = market = new SceneSupermarket(renderer.env)
  report('store geometry')
  particles = new ParticleSystem(area.scene)
  particles.flare = await loadFlare().catch(() => null)
  area.scene.add(outline)
  home = new SceneSafehouse(renderer.env, sound, feedback, (v) => {
    shake = v
  })
  report('room geometry')
  last = performance.now()
  frame(last)
  report('first frame')
  for (const id of ['play', 'sequel', 'north', 'continueNorth', 'bestiary']) $(id).disabled = false
  $('loading').style.opacity = '0'
  $('loading').addEventListener('transitionend', () => ($('loading').hidden = true), { once: true })
}
init().catch((err) => {
  $('loading').textContent = '场景加载失败，请检查 WebGL 2 支持并刷新页面。'
  console.error(err)
})
