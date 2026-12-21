import { plans } from './Assignments.js'
import { legs, openings, results } from './NorthLine.js'
const key = (k, s) => '<span><kbd>' + k + '</kbd>' + s + '</span>'
const quote = (who, words) => '<div class="quote"><b>' + who + '</b><span>' + words + '</span></div>'
const next = key('F', '继续')
const chapter = (r) => '北岸来信　 / 　第 ' + r.map.day + ' 天　 ·　 ' + r.map.place

export function brief(panel, r, continuing) {
  const first = !r.leg
    ? quote('第七夜　·　' + r.opening, openings[r.opening])
    : quote(legs[r.leg - 1].steps.at(-1).speaker, legs[r.leg - 1].steps.at(-1).message)
  const back = continuing
    ? quote('继续调查', '上次停在「' + r.current.name + '」。已收物资和选择都已保留。')
    : ''
  panel.show(
    'brief',
    chapter(r),
    r.map.title,
    first +
      quote('林遥', r.map.open) +
      back +
      '<div class="logpath">' +
      plans[r.leg] +
      '</div><div class="lognext">F 交互，K 制作武器，左键轻击，右键或 Z 重击。空格推挡，Q 闪光，J 看手记。</div>',
    next,
  )
}
export function journal(panel, r, saved) {
  const list = r.map.steps.map((s, i) => (i < r.step ? quote(s.name, s.message) : '')).join('')
  panel.show(
    'fieldlog',
    chapter(r),
    '行动手记　' + r.step + ' / 6',
    quote('本站行动', plans[r.leg]) +
      list +
      quote('当前目标', r.current.name + '　/　' + r.current.verb) +
      '<div class="logpath">信件 ' +
      r.letters.length +
      ' / 5　 · 　残卷 ' +
      r.archives.length +
      ' / 5　 · 　' +
      (saved ? '进度已存到本机' : '完成下一步时尝试存档') +
      '</div>' +
      '<div class="lognext">F 交互，K 武器制作，左键轻击，右键或 Z 重击。C 轻走，R 投罐，空格推挡，Q 闪光，V 脉冲扫描附近档案与火桶，H 回血，X 热饮回温。</div>',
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
        r.archives.includes(i) ? leg.archive.text : '未收录（在 ' + leg.place + ' 按 V 扫描金属档案箱）',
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
      quote(s.speaker, s.message) +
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
        '第六点十三分　·　完整回响',
        '所有信件与残卷在车厢里摊开，被划掉的十二户门牌重新抄进了北岸名册。旧桥没有塌，风雪里多出一行新的注脚：林遥，已归队。',
      )
    : ''
  panel.show(
    'final',
    '北岸来信　/　十四日清晨　·　终章' + (r.trueEcho ? ' · 完整回响' : ''),
    ending.title,
    quote('林遥', ending.line) +
      quote('小满', '“遥遥姐，照片洗好了！你看，站台钟终于走到六点十三分了。”') +
      bonus +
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
    expired ? '诱导广播重启' : '信号中断',
    quote(
      '林遥',
      expired
        ? '先沿左边通道冲到路口广播桩。在它重新响起前切断信号。'
        : '我得把空罐扔到路的另一头。要是破门工追来，闪光只能争取两秒。注意靠近燃烧桶保暖。',
    ) + '<div class="logpath">本区域已完成的任务、档案和物资保留。</div>',
    key('F', '返回本区入口重试'),
  )
}
