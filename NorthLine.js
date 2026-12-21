import { Arsenal } from './Arsenal.js'
import { FieldOperation } from './FieldOperation.js'
import { Supplies } from './Rescue.js'

// Each stop has physical coordinates, its own interaction and a line retained in the log.
const stop = (x, z, name, verb, speaker, message, task = {}) => ({
  x,
  z,
  name,
  verb,
  speaker,
  message,
  ...task,
})
export const legs = [
  {
    day: 8,
    place: '十二楼医务点',
    title: '第十三张床',
    temp: -14,
    open: '安置点里住了十二个人，点名册上却有十三行。最后一行用我的笔迹写着“林遥，十四日失联”。',
    note: '小满把餐券折成一只船。“带上它。北岸开船的时候，把我妈妈也接回来。”',
    cache: [8, 10],
    archive: {
      pos: [-7.8, 10.2],
      name: '周岚的病历本',
      title: '医务点残卷 · 周岚的病历本',
      text: '“封桥前一晚，她把最后一盒退烧针留在了十二楼，自己揣着两块暖宝宝追去南街。病历末页夹着小满画的地图，上面标着：遥遥姐家在 1402，有亮灯。”',
    },
    patrol: [1, 4],
    code: '231',
    symbols: ['窗', '暖', '床'],
    steps: [
      stop(
        0,
        10,
        '值班台',
        '查点名册',
        '小满',
        '“最后一行是妈妈写的。她教我写你的名字，说你要是来晚了，也得给你留张床。”',
      ),
      stop(
        -8,
        -4,
        '护士推车',
        '取护理箱，步行护送',
        '林遥',
        '护理箱下压着一个信封。寄件人周岚，小满的妈妈。老周一直说她死在封桥那天。',
        { loot: 'water' },
      ),
      stop(
        8,
        3,
        '床头呼叫器',
        '按住 F 输液',
        '周岚的便签',
        '“先开供暖，再接病床，最后接窗边。别把三路同时合上。”',
      ),
      stop(
        -8,
        5,
        '分区电箱',
        '恢复护理供电',
        '老周',
        '“灯亮了。岚岚的信你看过了吧？电话里明明是她的声音，我就是不敢信。”',
        { puzzle: true },
      ),
      stop(
        8,
        -8,
        '药品保温柜',
        '分配物资',
        '小满',
        '“能不能给门外的人也留一份？有人每天从缝里给我塞糖，从来不进来。”',
        { decision: 'share' },
      ),
      stop(
        0,
        -14,
        '消防连廊',
        '打开封条',
        '周岚的信',
        '“遥遥，封桥那晚，我去追偷粮的车。记下车号，去南街找那台翻了的电台。别跟着有灯的车走。”',
      ),
    ],
  },
  {
    day: 9,
    place: '封锁的南街',
    title: '亮灯的空车',
    temp: -32,
    open: '街上的车齐刷刷亮了一次灯。每隔七秒，车载广播都会让幸存者去同一个路口。积雪上只有去时的脚印。',
    note: '后视镜下吊着第二只纸船。背面是车队的调度口令。“到站以后，请先报孩子的乳名。”',
    cache: [-8, -11],
    archive: {
      pos: [7.8, 10.8],
      name: '行车记录卡',
      title: '南街残卷 · 救护车行车记录',
      text: '“21:14，贺川把广播桩调成七秒循环，想把街上的感染者引向北岸封锁线。司机发现后把灭火器卡在油门上撞偏了车头，自己却没能下车。”',
    },
    patrol: [0, 3, 7],
    symbols: ['87.6', '91.4', '103.2'],
    code: '312',
    steps: [
      stop(
        0,
        11,
        '封路岗亭',
        '启动声控锁',
        '老周',
        '“车尾箱是声控的。从岗亭侧面向街心光圈扔个空罐，等锁响就绕过去。”',
      ),
      stop(
        8,
        -6,
        '事故车尾箱',
        '核对车号',
        '林遥',
        '北岸 17 号。车门有一道新划痕。副驾塞满面包，驾驶座上只有一个踩住油门的灭火器。',
        { loot: 'noodles' },
      ),
      stop(
        -8,
        6,
        '巡逻车电台',
        '抄收频点',
        '司机留言',
        '“依次找 103.2、87.6、91.4。指针和绿线重合，就把频道锁住。”',
      ),
      stop(
        8,
        6,
        '中继器',
        '调谐求救频道',
        '周岚',
        '“爸？别挂！小满小时候叫小船，对不对？我被困在北岸站。快去关广播桩！三十五秒后它又会把人引到街上。”',
        { puzzle: true },
      ),
      stop(
        -8,
        -4,
        '路口广播桩',
        '切断诱导信号',
        '林遥',
        '喇叭断电后，南边传来一阵急促的敲击。有人在供热站的管道里敲摩斯码。',
      ),
      stop(
        0,
        -14,
        '检修入口',
        '下到供热站',
        '老周',
        '“三短三长三短。救命。那条管子直通北岸，封桥之前我焊的。”',
      ),
    ],
  },
  {
    day: 10,
    place: '滨江供热站',
    title: '会敲门的水管',
    temp: 3,
    open: '供热站温度计第一次爬过了零。水珠落到台账上，一行又一行被划掉的地址从墨迹下面浮了出来。',
    note: '检修员的工作证背面写着“红灯还有电，就把它留在岔路口。后来的人会知道哪条路通着。”',
    cache: [8, -10],
    archive: {
      pos: [-7.8, -10.8],
      name: '焊工笔记',
      title: '供热站残卷 · 老周的焊工笔记',
      text: '“这条备用暖气管当年是按防空标准焊的，敲三下能传到三公里外的北岸站台。我原以为这辈子用不上，没想到最后是女儿顺着它给我回信。”',
    },
    patrol: [4, 2, 5],
    symbols: ['进水', '回流', '泄压'],
    code: '321',
    steps: [
      stop(
        0,
        10,
        '检修台',
        '翻开台账',
        '林遥',
        '贺川收走的不只是我家的东西。每搬空一户，他就在台账上划掉一个地址，写上“无人存活”。',
      ),
      stop(
        -8,
        -6,
        '回流管',
        '敲开红色泄压阀',
        '检修员',
        '“管壁结冰。按红、蓝、白顺序复位。红是泄压，蓝是回流，白是进水。”',
      ),
      stop(
        8,
        6,
        '回流扳手',
        '敲开蓝色回流阀',
        '林遥',
        '回流阀一松，扳手掉在脚边。上面也缠着一圈红线。小满说，天天送糖来的人戴着一顶灯帽。',
      ),
      stop(
        8,
        -4,
        '总阀',
        '稳压并锁阀',
        '管道里的声音',
        '“这里是北岸冷藏车。我们用暖气管跟外面说话。听得见就敲一下。”',
        { puzzle: true },
      ),
      stop(
        -8,
        5,
        '备用机组',
        '切换供电方向',
        '老周',
        '“热水只够留一路。给列车解冻，或者给房顶上的发射器。你拿主意。”',
        { decision: 'power' },
      ),
      stop(
        0,
        -14,
        '货运井',
        '带走调度本',
        '林遥',
        '调度本的末页是我的签名。再往下一翻，夹着一张我从没拍过的照片。照片上，我正抱着小满登车。',
      ),
    ],
  },
  {
    day: 12,
    place: '北岸广播塔',
    title: '明天的合影',
    temp: -39,
    open: '照片背后写着十四日。还有两天。电台里，另一个我正在一遍遍地喊话。她知道我手上戴的是哪枚戒指。',
    note: '塔顶的信封里还有一张底片。同一个月台，空空荡荡。原来未来也会有两种洗法。',
    cache: [-8, 9],
    archive: {
      pos: [7.8, -10.6],
      name: '备用磁带',
      title: '广播塔残卷 · 另一卷磁带',
      text: '“林遥，如果你听到这盘带子，说明你已经比我走得更远了。上一次我们没查清东侧支腿的冻胀，桥面在六点十二分断成两截。别回头，先锁支腿。”',
    },
    patrol: [6, 5, 3, 0],
    symbols: ['低', '中', '高'],
    code: '132',
    steps: [
      stop(
        0,
        10,
        '防冰工具箱',
        '取备用天线',
        '林遥',
        '照片上，站台钟停在六点十二分。正是我上一次在十四楼等到天亮的时间。',
        { loot: 'water' },
      ),
      stop(
        8,
        -7,
        '东侧天线',
        '远距锁定东向信标',
        '未来的林遥',
        '“等一下，别照我说的做。先问我一个只有活人能回答的问题。”',
      ),
      stop(
        -8,
        5,
        '西侧天线',
        '远距锁定西向信标',
        '林遥',
        '“我敲了几下？”我用指甲在话筒上轻轻敲了三下。她笑了。“前两下短，第三下长。再来一遍，我就知道是你。”',
      ),
      stop(
        8,
        4,
        '频谱仪',
        '读取回波曲线',
        '周岚',
        '“我在车里看见了，第一段低，第二段高，第三段居中。把波形对上，我们就能一起听。”',
      ),
      stop(
        -8,
        -7,
        '塔顶发射机',
        '回应管道敲击',
        '未来的林遥',
        '“你们上车那次，车开了，桥却塌了。再来一次，先放下旧桥的支腿。别让小满看见水。”',
        { puzzle: true },
      ),
      stop(
        0,
        -14,
        '下行升降台',
        '标记旧桥',
        '林遥',
        '相纸开始褪色。光斑从桥面慢慢爬到我的袖口。我把照片放回贴身的衣袋里。',
      ),
    ],
  },
  {
    day: 14,
    place: '北岸总站',
    title: '六点十二分',
    temp: -21,
    open: '最后一趟列车在站台等着。老周背着小满从楼梯间跑出来。玻璃另一面，周岚把手掌贴在了车窗上。',
    note: '最后一只船里藏着一小包水果糖。北岸的孩子们在包装上画满了灯，答应把每一盏都点亮。',
    cache: [8, 10],
    archive: {
      pos: [-7.8, -10.5],
      name: '手绘车票',
      title: '总站残卷 · 未寄出的车票',
      text: '“硬纸板上用红铅笔写着：起点 1402，终点有太阳的地方，乘车人：小满、爷爷、妈妈、遥遥姐，还有把糖塞进门缝的叔叔。检票章是可乐拉环压出来的。”',
    },
    patrol: [4, 6, 7, 5, 3],
    symbols: ['东', '中', '西'],
    code: '213',
    steps: [
      stop(
        0,
        10,
        '站长室窗口',
        '签收路单',
        '周岚',
        '“桥面结冰了。东侧和西侧各有一台千斤顶。两边都撑住，才能让车过桥。”',
      ),
      stop(
        -8,
        -5,
        '西侧支腿',
        '锁定西侧',
        '林遥',
        '铁销打到底，桥下传来一声沉响。照片上消失的第一根钢梁重新显了出来。',
      ),
      stop(8, 5, '东侧支腿', '锁定东侧', '老周', '“两盏绿灯都亮了。我找到了调度员的手抄本，听好了。”'),
      stop(
        -8,
        6,
        '调度箱',
        '读取手抄本',
        '调度员',
        '“中段先试一次，东段要多顶一次，西段最后动。别忘了，三段千斤顶是连在一起的。”',
      ),
      stop(
        8,
        -7,
        '道岔控制台',
        '同步升起桥面',
        '小满',
        '“遥遥姐，得守住车门让大家上车！还有一群人在跑，行李车里能不能也坐人？”',
        { puzzle: true },
      ),
      stop(
        0,
        -14,
        '北岸列车',
        '决定发车方案',
        '周岚',
        '“支腿撑住了。车头的灯照到人了。一节空车厢，开还是不开？”',
        { decision: 'final' },
      ),
    ],
  },
]
export const openings = {
  独守: '老周隔着两道门回话。“那晚我们熬过来了。这回你凭什么让我信你？”',
  接力: '“你的十二份救了整层楼。”老周把备用闪光器交给了我。',
  回声: '贺川被看住了。住户把查获的调度单交给我，纸上列着十二个被清空的家。',
}
export const results = [
  {
    title: '最后一班车',
    line: '列车准点过桥。小满用手指在车窗上画了一艘小船。雾散以后，那艘船还停在原来的站台上。',
  },
  {
    title: '多一节春天',
    line: '最后一名乘客进来，把一小包糖放在小满手里。车轮驶过最后一道桥缝。十四日的合影里，多了一整排陌生的笑脸。',
  },
  {
    title: '灯塔仍在',
    line: '我把五封信一封一封念完。河对岸亮起第一盏灯，然后是第二盏。列车载着孩子们驶离，我和老周留下，给下一批人报路。',
  },
]
export class NorthLine {
  constructor(stock, opening = '接力') {
    this.stock = stock
    this.kit = new Arsenal()
    this.opening = opening
    this.leg = 0
    this.step = 0
    this.letters = []
    this.archives = []
    this.gave = false
    this.heat = false
    this.final = -1
    this.digits = ''
  }
  get alarm() {
    return this.leg === 1 && this.step === 4
  }
  get platform() {
    return this.leg === 4 && this.step === 5
  }
  get map() {
    return legs[this.leg]
  }
  get current() {
    return this.map.steps[this.step]
  }
  get capacity() {
    return (this.opening === '独守' ? 3 : 4) + (this.gave ? 1 : 0)
  }
  get cooldown() {
    return this.opening === '回声' || (this.leg >= 3 && !this.heat) ? 7 : 10
  }
  get fare() {
    return this.heat ? 4 : 8
  }
  get canStay() {
    return this.letters.length === legs.length && this.gave
  }
  get trueEcho() {
    return this.letters.length === legs.length && this.archives.length === legs.length
  }
  get choices() {
    switch (this.current.decision) {
      case 'share':
        return [
          ['给门外留下 4 件物资', '体力上限 +1，开启守塔路线', this.stock.total >= 4],
          ['保留物资', '留作路上补给', true],
        ]
      case 'power':
        return [
          ['为列车解冻', '末班车额外车厢只需 4 件物资', true],
          ['给发射器供电', '后两站闪光冷却缩短至 7 秒', true],
        ]
      case 'final':
        return [
          ['按时发车', '带十二楼的住户过桥', true],
          ['加挂行李车', '交付 ' + this.fare + ' 件物资，载上追车的人', this.stock.total >= this.fare],
          ['留守灯塔', '需在医务点分享物资，并收齐 5 封信', this.canStay],
        ]
      default:
        return []
    }
  }
  findLetter() {
    if (this.letters.includes(this.leg) || this.final !== -1) return false
    this.letters.push(this.leg)
    this.stock.store('noodles', 6)
    return true
  }
  findArchive() {
    if (this.archives.includes(this.leg) || this.final !== -1) return false
    this.archives.push(this.leg)
    this.stock.store('water', 3)
    return this.map.archive
  }
  advance(n = 0) {
    if (this.final !== -1) return 'locked'
    const step = this.current
    if (step.puzzle && this.leg > 0) {
      if (!(n instanceof FieldOperation) || n.leg !== this.leg || !n.solved) return 'locked'
    } else if (step.puzzle) {
      if (![1, 2, 3].includes(n)) return 'locked'
      this.digits += n
      if (!this.map.code.startsWith(this.digits)) {
        this.digits = ''
        return 'wrong'
      }
      if (this.digits !== this.map.code) return 'more'
      this.digits = ''
    } else if (step.decision) {
      if (!this.choices[n - 1]?.[2]) return 'locked'
      if (step.decision === 'share' && n === 1) this.gave = this.stock.spend(4)
      if (step.decision === 'power') this.heat = n === 1
      if (step.decision === 'final') {
        if (n === 2) this.stock.spend(this.fare)
        this.final = n - 1
        return 'end'
      }
    } else if (n) return 'locked'
    if (step.loot) this.stock.store(step.loot, 6)
    if (++this.step === this.map.steps.length) {
      this.step = 0
      this.leg++
      return 'travel'
    }
    return 'ok'
  }
  save() {
    const { leg, step, letters, archives, opening, heat, gave, stock } = this
    return JSON.stringify({
      leg,
      step,
      letters,
      archives,
      opening,
      heat,
      gave,
      kit: this.kit,
      lots: stock.lots,
    })
  }
  static restore(raw) {
    try {
      const { leg, step, letters, archives = [], opening, heat, gave, kit, lots } = JSON.parse(raw)
      if (
        !Number.isInteger(leg) ||
        !Number.isInteger(step) ||
        !legs[leg]?.steps[step] ||
        !Object.hasOwn(openings, opening) ||
        ![heat, gave].every((x) => typeof x === 'boolean') ||
        !Array.isArray(letters) ||
        new Set(letters).size !== letters.length ||
        !letters.every((i) => Number.isInteger(i) && i >= 0 && i <= leg) ||
        !Array.isArray(archives) ||
        new Set(archives).size !== archives.length ||
        !archives.every((i) => Number.isInteger(i) && i >= 0 && i <= leg) ||
        !Array.isArray(lots) ||
        lots.length > 64
      )
        return null
      const stock = new Supplies()
      for (const { amount, cents } of lots) {
        if (
          !Number.isInteger(amount) ||
          amount < 0 ||
          amount > 10000 ||
          !Number.isInteger(cents) ||
          cents < 0 ||
          cents > 100000
        )
          return null
        stock.lots.push({ amount, cents })
        stock.total += amount
        stock.value += amount * cents
      }
      stock.value /= 100
      return Object.assign(new NorthLine(stock, opening), {
        leg,
        step,
        letters,
        archives,
        heat,
        gave,
        kit: Arsenal.restore(kit),
      })
    } catch {
      return null
    }
  }
}
