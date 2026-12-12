<script setup>
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/gameStore.js'
import { useCharacterStore } from '@/stores/characterStore.js'
import { useChatStore } from '@/stores/chatStore.js'
import { useImplantStore } from '@/stores/implantStore.js'
import { useWorldStore } from '@/stores/worldStore.js'
import { ref, computed } from 'vue'

const router = useRouter()
const game = useGameStore()
const character = useCharacterStore()
const chat = useChatStore()
const implant = useImplantStore()
const world = useWorldStore()

// ── 世界设定 ──
const cityName = ref('夜之城')
const district = ref('下城区')
const background = ref('街头小子')
const debt = ref('欠企业一大笔义体改装费')
const era = ref('2077')

// ── 角色 ──
const charName = ref('')

// ── 属性分配 ──
const ATTR_MIN = 2
const ATTR_MAX = 3
const FREE_POINTS = 2

const attrs = ref({
  reflex: ATTR_MIN,
  body: ATTR_MIN,
  tech: ATTR_MIN,
  street: ATTR_MIN
})

const remaining = computed(() =>
  FREE_POINTS - Object.values(attrs.value).reduce((s, v) => s + (v - ATTR_MIN), 0)
)

const attrMeta = [
  { key: 'reflex', label: '反射', desc: '攻击命中、闪避、先手', mechanical: '影响攻击检定 + 防御DC' },
  { key: 'body',   label: '肉体', desc: 'HP上限、近战伤害、承伤', mechanical: '每点+2 HP，影响近战命中' },
  { key: 'tech',   label: '技术', desc: '黑客、破解、义体维修', mechanical: '破解/维修检定，深潜模式' },
  { key: 'street', label: '街头', desc: '交易价格、NPC态度、情报获取', mechanical: '影响商店价格、声望获取' }
]

function inc(attr) {
  if (remaining.value > 0 && attrs.value[attr] < ATTR_MAX) {
    attrs.value[attr]++
  }
}

function dec(attr) {
  if (attrs.value[attr] > ATTR_MIN) {
    attrs.value[attr]--
  }
}

function startGame() {
  // 清空旧消息和义体（不依赖 $reset，setup store 不支持）
  chat.clearHistory()
  implant.implants = []

  // 世界设定
  const setting = {
    cityName: cityName.value,
    district: district.value,
    background: background.value,
    debt: debt.value,
    era: era.value,
    extraNotes: ''
  }
  game.turn = 0
  game.setWorld(setting)

  // 角色
  character.character.name = charName.value || '无名佣兵'
  character.character.background = background.value
  character.character.attributes = { ...attrs.value }
  character.character.humanity = 100
  character.character.maxHumanity = 100
  character.character.implants = []
  character.character.credits = 0
  character.character.streetCred = 0
  character.character.hp = 20 + (attrs.value.body - 2) * 2
  character.character.maxHp = 20 + (attrs.value.body - 2) * 2
  character.character.armor = 0
  character.character.status = 'alive'
  character.character.items = []
  character.character.attributeCaps = { reflex: 5, body: 5, tech: 5, street: 5 }
  character.equippedWeapon = null
  character.traumas = []

  // 写死开场场景（保证玩家进入游戏立即有叙事 + 选项）
  const bg = background.value
  const hooks = {
    '街头小子': {
      text: `雨水顺着生锈的防火梯滴下来，在脚边聚成一小滩反光的液体。\n${district.value}的霓虹招牌在湿漉漉的沥青上投下病态的粉色和青色。\n你已经在这里站了十分钟。维克多的诊室就在巷子尽头，门缝里漏出昏黄的灯光。\n口袋里的通讯器震了一下——债主今天的第三条消息。`,
      choices: ['去维克多的诊所', '查看通讯器消息', '沿着巷子往深处走']
    },
    '公司狗': {
      text: `写字楼的空调外机在头顶嗡嗡作响。你站在${district.value}的消防通道里，手里还攥着那张被保安搜出来的工牌。\n三个月前你还在 47 楼有独立办公室。现在你的信用卡全冻结了，唯一能用的是一张匿名预付卡。\n远处传来磁悬浮列车的轰鸣。`,
      choices: ['去附近的义体诊所', '联系以前的人脉', '找个地方过夜']
    },
    '流浪者': {
      text: `越野摩托的引擎在${district.value}边缘熄了火。最后一个加油站 80 公里前就过了。\n你把头盔摘下来，看着远处城市的天际线——巨型企业的霓虹招牌在低云下闪烁，像一群盯着猎物的眼睛。\n背包里还剩半天的干粮和一把没上膛的手枪。`,
      choices: ['进城找落脚点', '先去黑市打听消息', '在城外废弃仓库扎营']
    },
    '拾荒黑客': {
      text: `地下数据中心的应急灯在头顶闪烁，发出低沉的嗡嗡声。你蹲在${district.value}一个废弃的服务器机房中间，手指在便携终端上飞快滑动。\n企业防火墙在你第三层破解时就触发了警报。还有大概十分钟，安保无人机就会扫过这个街区。\n但数据包已经在下载了。`,
      choices: ['完成下载再撤离', '立刻拔线离开', '上传一个反向追踪脚本']
    }
  }

  const hook = hooks[bg] || hooks['街头小子']

  // 背景介绍（system 消息，在世界观设定 + 首条 DM 叙事之间）
  const bgIntros = {
    '街头小子': `2089 年，新檀香山。三家超级企业瓜分了这座太平洋上最后的自由城市。
你叫${charName.value || '无名佣兵'}，一个欠债的街头小子。七天之内要还清 5000 欧——或者用命抵。
你的债主叫「鱼叉」杰克。他不喜欢等人。

雨开始下了。你站在下城区一条巷子里。`,
    '公司狗': `2089 年，新檀香山。你曾经是织田重工的中层管理——直到内部审计那天。
他们说你发现了不该发现的东西。三天后你被解雇，公司信用卡冻结，个人账户标注为「安全风险」。
你欠公司「重新安置费」8000 欧——写在合同第 47 页的条款。

你站在企业区边缘的消防通道里，手里还攥着那张被保安搜出来的工牌。`,
    '流浪者': `2089 年，新檀香山。你的车队在穿越珊瑚集团的物流封锁线时被安保无人机扫射。
三辆车报废，两个家人重伤。车队老大说你欠大家一个交代——要么赔偿 6000 欧，要么永久离开。
你选择进城筹钱。

你把头盔摘下来，看着远处城市的天际线——巨型企业的霓虹招牌在低云下闪烁。`,
    '拾荒黑客': `2089 年，新檀香山。你在天堂数据的废弃服务器农场做数据挖掘。
你发现了一组被标记为「已删除」但实际上只是被隐藏的文件——记录了天堂数据在旧城区进行非法人体实验的证据。
你的终端被远程锁定，身份被标记为「数据恐怖分子」。唯一的出路：找到买家，把数据变现。

地下数据中心的应急灯在头顶闪烁。大概还有十分钟，安保无人机就会扫过这个街区。`
  }
  // 背景介绍存入 worldStore（由 GameBoard 开场覆盖层展示）
  world.introText = bgIntros[bg] || bgIntros['街头小子']

  chat.addMessage('dm', hook.text, [
    { type: 'option', choices: hook.choices },
    { type: 'scene', name: district.value, description: bg === '街头小子' ? '雨夜，霓虹灯在湿沥青上扭曲成病态的粉色和青色' : bg === '公司狗' ? '企业区边缘，清洁能源的嗡鸣掩盖不了腐败的气味' : bg === '流浪者' ? '城市边缘，荒野与霓虹的交界处' : '地下数据中心，警报声在走廊里回荡' }
  ])
  world.setScene(district.value, hook.text.split('\n')[0])

  router.push('/game')
}
</script>

<template>
  <div class="setup-page">
    <div class="setup-card">
      <h1 class="title">新游戏</h1>
      <p class="subtitle">赛博朋克 · 文字跑团</p>

      <div class="form">
        <!-- 角色名 -->
        <div class="section-label">角色</div>
        <label>
          <span>名字</span>
          <input v-model="charName" type="text" placeholder="输入你的角色名…" />
        </label>

        <!-- 属性分配 -->
        <div class="section-label">
          属性
          <span class="points-badge" :class="{ empty: remaining === 0 }">
            {{ remaining }} 点剩余
          </span>
        </div>
        <div class="attr-grid">
          <div v-for="m in attrMeta" :key="m.key" class="attr-row">
            <div class="attr-info">
              <span class="attr-label">{{ m.label }}</span>
              <span class="attr-desc">{{ m.desc }}</span>
              <span class="attr-mech">{{ m.mechanical }}</span>
            </div>
            <div class="attr-ctrl">
              <button
                class="attr-btn"
                :disabled="attrs[m.key] <= ATTR_MIN"
                @click="dec(m.key)"
              >−</button>
              <span class="attr-val" :class="{ boosted: attrs[m.key] > ATTR_MIN }">
                {{ attrs[m.key] }}
              </span>
              <button
                class="attr-btn"
                :disabled="attrs[m.key] >= ATTR_MAX || remaining <= 0"
                @click="inc(m.key)"
              >+</button>
            </div>
            <div class="attr-bar">
              <span
                v-for="i in ATTR_MAX"
                :key="i"
                class="bar-seg"
                :class="{ active: i <= attrs[m.key], base: i <= ATTR_MIN && i > attrs[m.key] }"
              ></span>
            </div>
          </div>
        </div>

        <!-- 世界设定 -->
        <div class="section-label">世界</div>
        <label>
          <span>城市</span>
          <input v-model="cityName" type="text" />
        </label>
        <label>
          <span>区域</span>
          <input v-model="district" type="text" />
        </label>
        <label>
          <span>年代</span>
          <input v-model="era" type="text" />
        </label>
        <label>
          <span>出身</span>
          <select v-model="background">
            <option>街头小子</option>
            <option>公司狗</option>
            <option>流浪者</option>
            <option>拾荒黑客</option>
          </select>
        </label>
        <label>
          <span>你欠谁的债</span>
          <textarea v-model="debt" rows="2"></textarea>
        </label>
      </div>

      <button class="btn-start" @click="startGame">进入城市</button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.setup-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at center, #1a1a2e 0%, $bg-dark 70%);
  overflow-y: auto;
}

.setup-card {
  width: 460px;
  padding: 32px;
  background: $bg-panel;
  border: 1px solid $slot-border;
  border-radius: 4px;
  margin: 24px 0;
}

.title {
  font-family: $font-mono;
  font-size: 24px;
  color: $neon-cyan;
  text-align: center;
}

.subtitle {
  text-align: center;
  color: $text-secondary;
  margin: 4px 0 24px;
  font-size: 13px;
}

// ── 分区标题 ──
.section-label {
  font-family: $font-mono;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: $neon-cyan;
  margin: 20px 0 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid $slot-border;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.points-badge {
  font-size: 11px;
  letter-spacing: 1px;
  color: $neon-green;
  font-family: $font-mono;

  &.empty { color: $neon-red; }
}

// ── 表单 ──
.form {
  display: flex;
  flex-direction: column;
  gap: 10px;

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;

    span {
      font-size: 12px;
      color: $text-secondary;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    input, select, textarea {
      background: $bg-input;
      border: 1px solid $slot-border;
      color: $text-primary;
      padding: 8px 10px;
      font-family: $font-body;
      font-size: 14px;
      border-radius: 2px;
      outline: none;

      &:focus { border-color: $neon-cyan; }
    }

    textarea { resize: vertical; }
  }
}

// ── 属性分配 ──
.attr-grid {
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: $bg-input;
  border: 1px solid $slot-border;
  border-radius: 2px;
  padding: 10px 12px;
}

.attr-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.attr-info {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.attr-label {
  font-family: $font-mono;
  font-size: 13px;
  color: $text-primary;
}

.attr-desc {
  font-size: 10px;
  color: $text-dim;
}

.attr-mech {
  font-size: 9px;
  color: rgba($neon-yellow, 0.5);
  font-family: $font-mono;
  margin-top: 1px;
}

.attr-ctrl {
  display: flex;
  align-items: center;
  gap: 8px;
}

.attr-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid $slot-border;
  color: $text-secondary;
  font-family: $font-mono;
  font-size: 14px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.1s;

  &:hover:not(:disabled) {
    border-color: $neon-cyan;
    color: $neon-cyan;
  }

  &:disabled {
    opacity: 0.2;
    cursor: default;
  }
}

.attr-val {
  font-family: $font-mono;
  font-size: 16px;
  width: 24px;
  text-align: center;
  color: $text-dim;

  &.boosted { color: $neon-cyan; }
}

.attr-bar {
  display: flex;
  gap: 3px;
}

.bar-seg {
  height: 3px;
  flex: 1;
  background: $slot-border;
  border-radius: 1px;

  &.base { background: rgba($text-dim, 0.4); }
  &.active { background: $neon-cyan; }
}

// ── 按钮 ──
.btn-start {
  width: 100%;
  margin-top: 20px;
  padding: 12px;
  background: transparent;
  border: 1px solid $neon-cyan;
  color: $neon-cyan;
  font-family: $font-mono;
  font-size: 15px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgba($neon-cyan, 0.1);
    box-shadow: 0 0 12px rgba($neon-cyan, 0.2);
  }
}
</style>
