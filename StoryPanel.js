import { TapeDeck } from './TapeDeck.js'
import { evidence, extraLogs } from './Story.js'
import { channels, describe, tapKey } from './Knock.js'

const el = (id) => document.getElementById(id)
const line = ([speaker, words]) => '<div class="quote"><b>' + speaker + '</b><span>' + words + '</span></div>'
const key = (key, label) => '<span><kbd>' + key + '</kbd>' + label + '</span>'
const option = (n, title, info) => '<div class="route">' + key(n, title) + '<small>' + info + '</small></div>'
const stamp = (n) => String(n).padStart(2, '0')
const taps = (title, pattern) =>
  '<div class="tapRow"><b>' +
  title +
  '</b>' +
  [...pattern.padEnd(3, '0')]
    .map((beat) => '<span class="beat beat' + beat + '">' + ['待敲', '短', '长'][beat] + '</span>')
    .join('') +
  '</div>'
const tapKeys = key('←', '短敲') + key('→', '长敲') + key('R', '重敲')
const wave =
  '<div class="wave" aria-hidden="true">' +
  Array.from(
    { length: 86 },
    (_, i) =>
      '<i style="height:' +
      Math.round(9 + 76 * Math.abs(Math.cos(i * 0.18) * Math.sin(i * i + 1))) +
      '%"></i>',
  ).join('') +
  '</div>'

export class StoryPanel {
  screen = null
  radioTab = 0
  deck = new TapeDeck()
  constructor(story, sound) {
    this.story = story
    this.sound = sound
  }
  show(screen, slug, heading, content, instructions) {
    this.screen = screen
    el('story').hidden = false
    el('story').dataset.screen = screen
    el('storySlug').textContent = slug
    el('storyTitle').textContent = heading
    el('storyBody').innerHTML = content
    el('storyKeys').innerHTML = instructions
    el('story').scrollTop = 0
    el('hud').hidden = true
  }
  close() {
    this.screen = null
    el('story').hidden = true
    el('hud').hidden = false
  }
  packing(stock) {
    const picked = this.story.kit
    const pickedLabel =
      picked === 1
        ? '护板　/　B1 体力 +1'
        : picked === 2
          ? '换来的电池　/　货梯供电 +6 秒'
          : '强光电容　/　B1 解锁 Q 键强光震慑 1 次'
    this.show(
      'packing',
      '1402　/　储物架工作台',
      '下楼前带什么？',
      line(['老周', '“检修梯太窄，只能腾出一只手。拆罐头做护板、换块电池，或者改一只强光电容防身。”']) +
        (picked
          ? '<div class="logpath">已携带' + pickedLabel + '</div>'
          : option(1, '自制护板', '消耗 2 件物资，B1 体力上限 +1') +
            option(2, '换取电池', '消耗 2 件物资，货梯供电 +6 秒') +
            option(3, '强光电容改装', '消耗 2 件物资，B1 可按 Q 震慑感染者 3.5 秒（1 次）') +
            '<div class="logpath">还剩 ' +
            stock.total +
            ' 件物资　/　' +
            (stock.total < 2 ? '物资不足，可直接出发' : '只能选一件，也可保留物资') +
            '</div>'),
      key('B', '返回安全屋'),
    )
  }
  radioTuner(tab = 0) {
    this.radioTab = tab
    const s = this.story
    if (tab >= 1 && tab <= 3) s.scanRadio(tab)
    const ch = tab >= 1 && tab <= 3 ? extraLogs.radioChannels[tab - 1] : null
    const scannedCount = [1, 2, 4].filter((b) => s.radioScanned & b).length
    this.show(
      'tuner',
      '1402　/　短波电台　·　已截获 ' + scannedCount + ' / 3 频段',
      ch ? ch.freq : '极寒应急频段扫描',
      wave +
        (ch
          ? line([ch.speaker, ch.text])
          : line(['林遥', '暴雪压低了云层，反而让楼里的短波信号窜了进来。按数字键切频监听。'])) +
        option(1, 'FM 87.6 物业应急频段', s.radioScanned & 1 ? '已监听' : '微弱循环信号') +
        option(2, 'FM 94.2 十二楼私频', s.radioScanned & 2 ? '已监听' : '有人低声通话') +
        option(3, 'FM 103.2 北岸残波', s.radioScanned & 4 ? '已监听' : '来自江对岸的杂音') +
        (s.radioAlert
          ? '<div class="logpath">已向十二楼发送加密敲击预警　/　第七夜货梯额外 +3 秒供电</div>'
          : option(4, '向十二楼发送预警脉冲', '提醒老周提前预热货梯电容（B1 供电 +3 秒）')),
      key('1 / 2 / 3', '切换频段') + key('4', '发送预警') + key('F', '收起电台'),
    )
  }
  journal(objective, progress) {
    const s = this.story
    const path = s.ending
      ? s.ending.name + '　/　' + s.ending.title
      : s.direct
        ? '直达第七夜　/　完整调查需从超市开始'
        : s.route === 'gate'
          ? '副闸通电　/　感染者晚 5 秒出闸'
          : s.route === 'archive'
            ? '录音柜通电　/　' + (s.tape ? '原带已备份' : '到 B1 装入电芯拼接母带')
            : '暴雪前　/　已收 ' + s.groups + ' 组物资'
    const notes = evidence
      .map(
        ({ id, title, hint, text }, i) =>
          '<div class="clue ' +
          (s[id] ? 'found' : '') +
          '"><b>' +
          stamp(i + 1) +
          '</b><div><strong>' +
          title +
          '</strong><span>' +
          (s[id] ? text : hint) +
          '</span></div><em>' +
          (s[id] ? '已取证' : '未收录') +
          '</em></div>',
      )
      .join('')
    const extra =
      (s.knock
        ? line([
            '北岸回电　·　' + describe(s.knock),
            '有人把三下长短全换了回来。“去北岸，替我把第十三行擦掉。”',
          ])
        : '') +
      (s.marketLog ? line([extraLogs.marketLog.title, extraLogs.marketLog.text]) : '') +
      (s.radioAlert ? line(['1402 短波记录', '已向十二楼发送加密预警脉冲，老周提前接通了电容预热。']) : '')
    this.show(
      'journal',
      '林遥　 / 　1402　　·　　调查 ' + (3 - s.missing.length) + ' / 3',
      '第七夜的回声',
      '<div class="memory">上一世，我循着小满的声音追下楼。身后的门被人锁死。我冻死在门外，未婚夫贺川说好要来接我，却一直没来。</div>' +
        notes +
        extra +
        '<div class="logpath">' +
        path +
        (s.bonus ? '　·　额外供电 +' + s.bonus + ' 秒' : '') +
        '</div>' +
        '<div class="lognext">' +
        objective +
        '　' +
        progress +
        '</div>',
      key('J', '收起手记') + '<small>阅读期间计时暂停</small>',
    )
  }
  call() {
    const pattern = this.story.knock
    this.sound.radio()
    this.show(
      'call',
      '第七夜　 / 　23:40　　·　　FM 87.6',
      '“你听，她就在门外。”',
      wave +
        [
          ['贺川　·　未婚夫', '“遥遥，别挂。小满跟我在门外呢。你听。”'],
          ['门外　·　间隔七秒', '“遥遥姐，开门。”　咔。　“遥遥姐，开门。”'],
          [
            '老周　·　十二楼',
            '“小满就在我腿上，烧得连勺子都握不住了。你走屋里的检修梯，去 B1 给货梯接电，药在冷柜里。”',
          ],
          pattern
            ? [
                '北岸女声　·　已核实　/　' + describe(pattern),
                '“把手从门把上拿开。去北岸，替我把第十三行擦掉。”她说话前也会先吸两口气。跟我一样。',
              ]
            : ['林遥', '两路杂音同时盖住了贺川的声音。有人在敲话筒。我跟小满玩过这个。'],
        ]
          .map(line)
          .join('') +
        option(1, '给副闸供电', '感染者晚 5 秒出闸') +
        option(2, '接通广播录音柜', '在配电柜拼接录音，取得原带') +
        (pattern ? '' : option(3, '先敲三下', '辨认另一头的人，再选供电线路')),
      key('1 / 2', '只能给一路供电，选定后无法更改') + key('Q', '先去查证'),
    )
  }
  signal(pattern = '', error = '') {
    this.beats = pattern
    const tracks = channels(pattern)
    this.show(
      'signal',
      '第七夜　 /　 23:40　　·　　1402 对讲机',
      tracks.length ? '哪一路有人在听？' : '小满的敲门游戏',
      line(['林遥', '“我敲三下。短的，你回长的。长的，你回短的。听见了吗？”']) +
        '<div class="tapDeck">' +
        taps('我发出的信号', pattern) +
        tracks.map((track, i) => taps(key(i + 1, '接收 ' + (i ? 'B' : 'A')), track)).join('') +
        '</div><div class="logpath" role="status">' +
        (error ||
          (tracks.length ? '一路只会重复。另一路接住了我的话。' : '用方向键自由敲三下，长短由你决定。')) +
        '</div>',
      (tracks.length ? key('1 / 2', '接通这一路') + key('R', '重敲') : tapKeys) + key('Q', '返回来电'),
    )
  }
  callback(pattern, beats = '', error = '') {
    this.beats = beats
    this.show(
      'callback',
      '十四日　 /　 06:12　　·　　北岸 → 1402',
      '门把还没转动',
      line(['第七夜　·　林遥', '“我敲三下。短的，你回长的。长的，你回短的。听见了吗？”']) +
        '<div class="tapDeck">' +
        taps('七天前的我', pattern) +
        taps('此刻的我', beats) +
        '</div><div class="logpath" role="status">' +
        (error || '对照上面三下，逐个交换长短。敲对后，列车将先行出发。') +
        '</div>',
      tapKeys + key('J', '重选发车方案'),
    )
  }
  tap(code) {
    const beat = tapKey(code)
    if (!beat || this.beats.length >= 3) return false
    this.sound.knock(Number(beat))
    this.beats += beat
    return true
  }
  archive(original = false) {
    if (original && !this.deck.edit.solved) {
      this.deck.open(this, () => {
        this.archive(true)
        this.editPointer?.(false)
      })
      this.editPointer?.(true)
      return
    }
    const data = original
      ? [
          ['小满　·　安全演习', '“遥遥姐，开门以前，要先看猫眼！你又忘啦？”'],
          ['贺川　·　录音未停', '“剪到‘门’字。她最疼这孩子。等她出去找人，你把门带上，先搬空 1402。”'],
          ['林遥', '上一世，我在楼道里给贺川打过电话。铃声从我家传出来。我还以为，他只是忘带手机了。'],
        ]
      : [
          ['播出带　·　7 秒循环', '“遥遥姐，开门。”　咔。　“遥遥姐，开门。”'],
          ['林遥', '尾音切得太齐了。柜子里还有一盘老周录的磁带，标签上画了个歪歪扭扭的笑脸。'],
        ]
    this.sound.tape(original)
    this.show(
      original ? 'original' : 'loop',
      'B1　 / 　广播录音柜　　·　　' + (original ? '母带 02' : '播出带 01'),
      original ? '多出来的半句话' : '第七秒，磁带又转回去了',
      wave + data.map(line).join(''),
      original
        ? key('F', '保存原带，继续合闸') + key('1', '对比播出带')
        : key('2', this.deck.edit.solved ? '查看演习母带' : '拼接演习母带'),
    )
  }
  epilogue() {
    const s = this.story
    const note =
      s.ending.name === '回声'
        ? '小票、调拨单和原带已交给住户。楼道的循环广播停了。'
        : s.tape
          ? '我留下了那盘原带。其他楼层的喇叭还在响。'
          : '还有一件事我没查清。那段录音，原来有多长？'
    this.show(
      'ending',
      '第八天　 / 　06:12　　·　　结局「' + s.ending.name + '」',
      s.ending.title,
      s.ending.lines.map(line).join('') +
        (s.knock
          ? line([
              '林遥',
              s.bill
                ? '我在小票背面记下三下敲击。再翻过来，收银时间变成了十四日清晨。'
                : '我把三下敲击抄进手记。对讲机上还亮着那通来电的日期。十四日清晨。',
            ])
          : '') +
        '<div class="logpath">' +
        note +
        '</div>',
      key('G', '继续第二幕 · 北岸来信') + key('F', '回到 1402') + key('R', '重玩'),
    )
  }
  input(code) {
    const n = Number(/^(?:Digit|Numpad)([1-4])$/.exec(code)?.[1])
    const next = ['Space', 'Enter', 'NumpadEnter', 'KeyF'].includes(code)
    if (code === 'ArrowDown' || code === 'ArrowUp') el('story').scrollTop += code === 'ArrowDown' ? 90 : -90
    switch (this.screen) {
      case 'journal':
        if (code === 'KeyJ' || next) this.close()
        break
      case 'tuner':
        if (n >= 1 && n <= 3) {
          this.sound.radio()
          this.radioTuner(n)
        } else if (n === 4 && !this.story.radioAlert) {
          this.story.sendAlert()
          this.sound.collect(1)
          this.radioTuner(this.radioTab)
        } else if (next || code === 'KeyJ') this.close()
        break
      case 'call':
        if (code === 'KeyQ') this.close()
        if (n === 3 && !this.story.knock) this.signal()
        if ((n === 1 || n === 2) && this.story.connect(n === 1 ? 'gate' : 'archive')) this.close()
        break
      case 'signal':
        if (code === 'KeyQ') this.call()
        else if (code === 'KeyR') this.signal()
        else if (this.tap(code)) this.signal(this.beats)
        else if (this.beats.length === 3 && (n === 1 || n === 2)) {
          if (this.story.tuneReply(this.beats, n)) this.call()
          else this.signal(this.beats, '连我的咳嗽也一模一样。是回音。换一路试试。')
        }
        break
      case 'splice':
        return this.deck.input(code)
      case 'loop':
        if (n === 2) this.archive(true)
        break
      case 'original':
        if (n === 1) this.archive()
        if (next) {
          this.story.recover()
          this.close()
        }
        break
      case 'ending':
        if (next) this.close()
    }
  }
}
