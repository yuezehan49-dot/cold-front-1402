import { population } from './WorldModel.js'
import { tools } from './Tactics.js'
import { plans } from './Assignments.js'
import { legs, openings, results } from './NorthLine.js'
import { describe } from './Knock.js'
const key = (k, s) => '<span><kbd>' + k + '</kbd>' + s + '</span>'
const quote = (who, words) => '<div class="quote"><b>' + who + '</b><span>' + words + '</span></div>'
const next = key('F', '继续')
const chapter = (r) => '北岸来信　 / 　第 ' + r.map.day + ' 天　 ·　 ' + r.map.place

function signalNote(r) {
  if (r.heat) return quote('1402　·　断线', '机组正在给列车解冻。行李车只需 4 件物资，电台无法回拨。')
  if (r.callbackPattern)
    return quote(
      (r.knock ? '第七夜的敲击' : '备用磁带') + '　·　' + describe(r.callbackPattern),
      r.leg >= 3 || (r.leg === 2 && r.step === 5)
        ? '发射器有电。到总站后，可以把电话打回 1402。'
        : '北岸女声让我擦掉第十三行。想给她回话，得让供热站给发射器供电。',
    )
  if (r.leg === 3) return quote('失落的信号', '在广播塔按 V 找到备用磁带，才能从总站回拨 1402。')
  return ''
}

const overwriteNote = '旧存档已保留。完成值班台的「查点名册」后，新进度将覆盖旧存档。'
export const crossings = {
  plow: [
    '跨江桥 · 除雪车 06',
    '给引导车清出一条路',
    '“桥面的雪封死了，先开养护车打通四处积雪。我把 017 开到桥头接你。”',
    'W 加速，A / D 转向，S 减速或倒车，空格急刹。保持 16 km/h 以上撞开积雪，沿绿色箭头绕开水泥墩。铲刀结冰时按 F 下车，到两侧锁扣旁分别按住 F 除冰，再回驾驶室按 F。',
  ],
  cars: [
    '北岸 017 · 引导车',
    '设备车的检修梯',
    '“引导车上桥了。设备车前门卡死，只能从车顶绕过去。后面的客车还在等调度！”',
    '穿过客车和冷藏车，在设备车尽头按 F 爬上检修梯。F 关门或释放干冰，Q 闪光，空格推挡。',
  ],
  roof: [
    '北岸 017 · 车顶',
    '风从江上来',
    '“看红白风向旗！别让追兵跟你进司机室。”',
    '击退三名追兵。横风来时按住 C 稳住，或者躲在风机背后。趁风起，用 Q 闪光、空格推挡或 F 释放干冰，眩晕的敌人会被风卷走。清场后从前方天窗按 F 下车顶。',
  ],
  cab: [
    '北岸 017 · 司机室',
    '最后一通调度',
    '“你听到了吗？后面那列车在叫我们。”',
    '到车头电台按 F 选择发车方案。可以先取信或残卷，按 J 确认线索。',
  ],
}
export function brief(panel, r, continuing, protectedSlot) {
  const stage = crossings[r.segment]
  if (stage)
    return panel.show(
      'brief',
      stage[0],
      stage[1],
      quote('周岚', stage[2]) + '<div class="logpath">' + stage[3] + '</div>',
      next,
    )
  const first = !r.leg
    ? quote('第七夜　·　' + r.opening, openings[r.opening])
    : quote(legs[r.leg - 1].steps.at(-1).speaker, legs[r.leg - 1].steps.at(-1).message)
  const back = continuing
    ? quote('继续调查', '上次停在「' + r.current.name + '」。已收物资和选择都已保留。')
    : protectedSlot
      ? quote('重新开局', overwriteNote)
      : ''
  panel.show(
    'brief',
    chapter(r),
    r.map.title,
    first +
      quote('林遥', r.map.open) +
      signalNote(r) +
      back +
      '<div class="logpath">' +
      plans[r.leg] +
      '</div><div class="lognext">F 交互，K 制作武器，Q 闪光。1 火瓶，2 喇叭，3 捕兽夹，4 信号弹。按 J 查配方。按 N 打开北岸电台，推演风雪和撤离路线。</div>',
    next,
  )
}
export function journal(panel, r, slot) {
  const status = slot.protectsPrevious(r)
    ? overwriteNote
    : slot.saved
      ? '进度已存到本机'
      : slot.stale
        ? '已存在更新的存档，本次进度未覆盖　/　可回标题读取'
        : slot.failed
          ? '存档失败　/　完成下一步时将自动重试'
          : '完成下一步时尝试存档'
  const list = r.map.steps.map((s, i) => (i < r.step ? quote(s.name, r.report(s)) : '')).join('')
  panel.show(
    'fieldlog',
    chapter(r),
    '行动手记　' + r.step + ' / 6',
    quote('本站行动', crossings[r.segment]?.[3] ?? plans[r.leg]) +
      quote(
        '战术工具 · 零件 ×' + r.kit.parts,
        tools
          .map(([name, count, desc], i) => i + 1 + ' ' + name + '（' + count + ' 零件） ' + desc)
          .join('<br>') + '<br>X 火桶旁用 1 物资煮汤，60 秒抗寒、移速 +12%。雷达紫点为清户队，绿点为同伴。',
      ) +
      signalNote(r) +
      list +
      quote('当前目标', crossings[r.segment]?.[1] ?? r.current.name + '　/　' + r.current.verb) +
      '<div class="logpath">信件 ' +
      r.letters.length +
      ' / 5　 · 　残卷 ' +
      r.archives.length +
      ' / 5　 · 　' +
      status +
      '</div>' +
      '<div class="lognext">F 交互，K 武器制作，左键轻击，右键或 Z 重击。C 轻走，R 投罐，空格推挡，Q 闪光，V 脉冲扫描附近档案与火桶，H 回血，X 火桶旁煮汤。</div>',
    key('J', '返回') + key('L', '信件与残卷') + key('↑ ↓', '滚动'),
  )
}
export function letters(panel, r) {
  const letterRows = legs
    .map((leg, i) => quote('信件 · ' + leg.place, r.letters.includes(i) ? leg.note : '未找到'))
    .join('')
  const archiveRows = legs
    .map((leg, i) =>
      quote(
        '残卷 · ' + leg.archive.name,
        r.archives.includes(i) ? r.archiveAt(i).text : '未收录（在 ' + leg.place + ' 按 V 扫描金属档案箱）',
      ),
    )
    .join('')
  panel.show(
    'letters',
    chapter(r),
    '遗失的信 ' + r.letters.length + '/5　·　北岸残卷 ' + r.archives.length + '/5',
    letterRows + archiveRows,
    key('J', '返回手记') + next,
  )
}
export function inquiry(panel, r, err = '') {
  const s = r.current
  if (s.puzzle) {
    const clue = r.map.steps[r.leg === 2 ? 1 : r.step - 1]
    const symbols = r.map.symbols
    panel.show(
      'puzzle',
      chapter(r),
      s.verb,
      quote(clue.speaker, clue.message) +
        '<div class="logpath">' +
        [0, 1, 2].map((i) => symbols[Number(r.digits[i]) - 1] || '＿').join('　 →　 ') +
        '</div><div class="lognext">' +
        (err || '按下对应数字，依次接通三路。') +
        '</div>',
      symbols.map((s, i) => key(i + 1, s)).join('') + key('J', '返回'),
    )
  } else {
    panel.show(
      'choice',
      chapter(r),
      s.verb,
      quote(s.speaker, r.platform ? r.report(s) : s.message) +
        r.choices
          .map(
            ([title, hint, ok], i) =>
              '<div class="route ' +
              (ok ? '' : 'unavailable') +
              '">' +
              key(i + 1, title) +
              '<small>' +
              (ok ? '' : '未满足　') +
              hint +
              '</small></div>',
          )
          .join('') +
        '<div class="logpath">' +
        (err ||
          '库存 ' +
            r.stock.total +
            ' 件　/　信件 ' +
            r.letters.length +
            ' 封　/　残卷 ' +
            r.archives.length +
            ' 份') +
        '</div>',
      key('数字键', '确认选择') + key('J', '先去探索'),
    )
  }
}
export function finish(panel, r) {
  const ending = results[r.final]
  const bonus = r.trueEcho
    ? quote(
        '06:13　·　完整回响',
        '周岚把五封信和五份残卷铺在车厢地板上。贺川划掉的十二户门牌，她一户一户念。每念一个，车里就有人答一声“到”。',
      )
    : ''
  panel.show(
    'final',
    '北岸来信　/　十四日清晨　·　终章' + (r.trueEcho ? ' · 完整回响' : ''),
    ending.title,
    quote(
      '林遥',
      r.final === 3 && !r.knock
        ? '我守在引导车的电台前，照磁带上的节奏回了三下。“把手从门把上拿开。去北岸，替我把第十三行擦掉。”那头静了七秒。“你怎么跟我的声音一模一样？”'
        : ending.line,
    ) +
      (r.final === 3
        ? quote('1402　·　第七夜', '电话里传来落锁声。这一回，锁是从里面拧上的。') +
          quote(
            '小满　·　06:13',
            '“遥遥姐，橡皮给你留着呢。”我翻开点名册。第十三行的字已经淡了。我在旁边写了个“到”。',
          )
        : quote('小满', '“遥遥姐，照片洗好了！你看，站台钟终于走到六点十三分了。”')) +
      bonus +
      quote(
        '北岸电台　·　外勤回报',
        '五支外勤队中，' +
          r.world.parties +
          ' 支已抵达避难所，共 ' +
          r.world.safe +
          ' / ' +
          population +
          ' 人。' +
          (r.world.safe === population ? '五个频道依次报了平安。' : '未抵达的队伍仍在路上。'),
      ) +
      '<div class="logpath">第七夜 · ' +
      r.opening +
      '　 /　收信 ' +
      r.letters.length +
      ' / 5　 /　残卷 ' +
      r.archives.length +
      ' / 5　 /　剩余物资 ' +
      r.stock.total +
      ' 件</div>',
    key('R', '回到标题') + key('J', '重选发车方案'),
  )
}
export function down(panel, run, expired) {
  panel.show(
    'down',
    chapter(run),
    run.segment === 'plow' ? '车体受损，清障中断' : expired ? '诱导广播重启' : '信号中断',
    quote(
      '林遥',
      expired
        ? '从中继器出发，穿过桥墩往右拐。在广播重新响起前切断信号。'
        : run.segment === 'plow'
          ? '加速撞开白色雪堆，在水泥墩前提前转向绿色箭头。'
          : run.segment === 'roof'
            ? '听见预警就按住 C，等风到时再用 Q。破门工也能被横风吹走。'
            : run.ride
              ? '先放干冰冻住车里的追兵，再穿过门框按 F 关门。'
              : run.leg === 0
                ? '先找老周帮忙封窗，再去走廊架绊线。病人撤走就能离开。'
                : '我得把空罐扔到路的另一头。要是破门工追来，闪光只能争取两秒。注意靠近燃烧桶保暖。',
    ) + '<div class="logpath">本区域已完成的任务、档案和物资保留。</div>',
    key('F', '从检查点重试'),
  )
}
