// Data shared by schema, authoring checks and all views. No course-specific IDs.
export const blockLabels = {
  explanation: '概念說明',
  definition: '定義',
  statement: '命題',
  proof: '證明',
  derivation: '推導',
  pseudocode: '虛擬碼',
  code: '程式碼',
  diagram: '圖解',
  example: '範例',
  counterexample: '反例',
  insight: '關鍵洞察',
  pitfall: '易錯點',
  complexity: '複雜度',
  assessment: '自我練習',
  reference: '延伸閱讀',
}
export type Kind = keyof typeof blockLabels
export type NodeType = { id: string; label: string; required: Kind[] }

export const builtins: NodeType[] = [
  { id: 'topic', label: '主題', required: ['explanation'] },
  { id: 'definition', label: '定義', required: ['definition'] },
  { id: 'theorem', label: '定理', required: ['statement', 'proof'] },
  { id: 'lemma', label: '引理', required: ['statement', 'proof'] },
  { id: 'technique', label: '數學技巧', required: ['derivation'] },
  { id: 'algorithm', label: '演算法', required: ['pseudocode', 'proof', 'complexity'] },
  { id: 'data-structure', label: '資料結構', required: ['explanation', 'complexity'] },
  { id: 'mechanism', label: '機制', required: ['explanation'] },
  { id: 'system', label: '系統', required: ['diagram', 'explanation'] },
  { id: 'pattern', label: '解題模式', required: ['example'] },
  { id: 'comparison', label: '比較', required: ['explanation'] },
  { id: 'pitfall', label: '常見陷阱', required: ['counterexample', 'pitfall'] },
]
export const relationLabels = {
  requires: '需要先修',
  derives_from: '推導自',
  applies: '運用',
  generalizes: '推廣自',
  contrasts_with: '對照',
  implemented_by: '實作方式',
  proves: '證明',
  related_to: '相關概念',
}
export type Relation = keyof typeof relationLabels
export const statusLabels = { stub: '待展開', partial: '部分完成', complete: '內容完整' }
export const verificationLabels = { unverified: '尚未查證', reviewed: '已審閱', verified: '已核實' }
export const originLabels = {
  source: '出自教材',
  explanation: '延伸說明',
  derivation: '自行推導',
  unverified: '尚未查證',
}
export const masteryLabels = ['辨識', '解釋', '推導', '應用', '遷移'] as const
