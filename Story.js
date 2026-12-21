// A run owns one copy. Clues never occupy space in the tradable inventory.
export const evidence = [
  {
    id: 'bill',
    title: '超市留底联',
    hint: '在惠万家收取任意一组物资',
    text: 'BX-17 批次的楼道播音器，十二台。订购人周守义。老周是小满的爷爷，他为什么要买这些东西？',
  },
  {
    id: 'order',
    title: '门旁的调拨单',
    hint: '在 1402 监控里用空格放大门贴',
    text: '同一批 BX-17，签收人却是贺川。我把婚房钥匙交给他那天，他给我家装了这只喇叭。',
  },
  {
    id: 'tape',
    title: '演习原带',
    hint: '让老周给录音柜通电，在 B1 还原录音',
    text: '小满教大家开门前看猫眼。贺川把她的话剪成了求救，连他交代搬空我家的声音也留在了磁带上。',
  },
]

export const extraLogs = {
  marketLog: {
    title: '惠万家值班日志',
    speaker: '夜班店长　·　残页',
    text: '“19:40，有个姓贺的男人开着厢货来提走了十二台播音器和三箱封门胶带，说是滨江雅苑物业演习急用。他走前还问了冷链库里退烧药放在哪层。”',
  },
  radioChannels: [
    {
      freq: 'FM 87.6　/　物业应急频段',
      speaker: '物业值班室　·　自动循环',
      text: '“本小区备用发电机仅够维持地下冷链与货运电梯，请勿私自开启楼道门禁。重复：所有住户切勿轻信门外广播。”',
    },
    {
      freq: 'FM 94.2　/　十二楼私频',
      speaker: '周守义　·　低声通话',
      text: '“小满烧到三十九度了，还在数可乐拉环。她说遥遥姐平时最细心，肯定不会上当。岚岚走前留了话，北岸的桥还没完全塌……”',
    },
    {
      freq: 'FM 103.2　/　北岸气象台残波',
      speaker: '未知女声　·　杂音断续',
      text: '“……滋滋……北岸站台还有一列冷藏车未发车……听到请记下频点 103.2、87.6、91.4……别跟着亮灯的空车走……”',
    },
  ],
}

export const endings = {
  alone: {
    name: '独守',
    title: '门里，只有我',
    lines: [
      ['林遥', '我没按十二楼。货梯爬过那一层时，有人用指节轻轻敲了敲铁门。'],
      ['1402　·　06:12', '火锅里还滚着两双筷子。我捞出一双，擦干，放回了抽屉。'],
      ['楼道广播', '“遥遥姐，开门。”隔了七秒，它又叫了一遍。'],
    ],
  },
  relay: {
    name: '接力',
    title: '十二楼的灯亮了',
    lines: [
      ['老周', '“十二份，正好一人一份。药收到了。小满醒了，非要给你寄个东西。”'],
      ['林遥', '货梯又上了两层。轿厢正中放着一枚用红线缠好的可乐拉环。'],
      ['小满的纸条', '“遥遥姐，贺叔叔那枚你别戴了。明天我来给你量手指。”'],
    ],
  },
  voice: {
    name: '回声',
    title: '这次，让她把话说完',
    lines: [
      ['全楼广播　·　小满', '“遥遥姐，开门以前，要先看猫眼！你又忘啦？”'],
      ['老周', '“十二份和药都到了。大家听见贺川的原话，把他堵在搬粮的货车里了。小满，你自己讲。”'],
      ['小满　·　直播', '“遥遥姐，拉环戒指收到没？你先别开门。等雪停了，我来敲。你从猫眼里认我。”'],
    ],
  },
}

export class Story {
  groups = 0
  kit = 0
  marketLog = false
  radioScanned = 0
  radioAlert = false
  prepare(stock, option) {
    if (this.kit || this.ending || ![1, 2, 3].includes(option) || !stock.spend(2)) return false
    this.kit = option
    return true
  }
  order = false
  route = null
  tape = false
  ending = null
  direct = false
  get bill() {
    return this.groups > 0
  }
  get bonus() {
    return (this.groups >= 5 ? 8 : 0) + (this.kit === 2 ? 6 : 0) + (this.radioAlert ? 3 : 0)
  }
  get delay() {
    return this.route === 'gate' ? 5 : 0
  }
  get hasFlash() {
    return this.kit === 3
  }
  get missing() {
    return evidence.filter(({ id }) => !this[id])
  }
  scanRadio(channel) {
    if (![1, 2, 3].includes(channel)) return false
    this.radioScanned |= 1 << (channel - 1)
    return true
  }
  sendAlert() {
    if (this.radioAlert) return false
    this.radioAlert = true
    return true
  }
  connect(route) {
    if (this.direct || this.route || !['gate', 'archive'].includes(route)) return false
    this.route = route
    return true
  }
  recover() {
    if (this.route !== 'archive' || this.tape) return false
    this.tape = true
    return true
  }
  resolve(run, option) {
    if (this.ending || ![1, 2, 3].includes(option) || (option === 3 && this.missing.length)) return false
    if (!run.leave(option !== 1)) return false
    this.ending = endings[['alone', 'relay', 'voice'][option - 1]]
    return true
  }
}
