$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$d = Get-Content -LiteralPath (Join-Path $root 'data\raw\catalog_raw.json') -Raw -Encoding UTF8 | ConvertFrom-Json

# 依据 000_思维导图使用指导 的七域能力树做初筛
$rules = [ordered]@{
  '身体与精力' = @('肌肉','健身','训练','早餐','睡眠','睡','提肛','盆底','疾病','急诊','形象','外貌','薄肌','身体','精力','周末','作息','饮食','健康')
  '沟通与关系' = @('沟通','接话','安慰','表达','人情','送礼','销售','聊天','关系','情商','说话','拒绝','边界','冲突','讨好','老实人','社恐','人格','恶意','攻击','面子','请求','倾听','潜规则','处世')
  '工作与职业' = @('简历','面试','求职','跳槽','实习','职场','领导','同事','转正','群面','offer','试用期','老油条','社招','校招','工作','职业','入职','汇报','留痕','裁员','岗位','毕业生','外贸','调研')
  '商业与赚钱' = @('副业','赚钱','创业','变现','商业','收入','财富','存款','自由','项目','客户','成交','定价','流量','自媒体','宝妈','电商','订单','外贸','投资','资产')
  '思考与决策' = @('思维','认知','决策','第一性','逻辑','判断','选择','目标','规划','复盘','执行','具体','调查','试错','元认知','注意力','专注','脑子','学习','读书','QBS','AI','工具','方法论')
  '心理与行动' = @('心态','情绪','内耗','焦虑','自信','恐惧','逃避','勇气','行动','低谷','失败','挫折','羞耻','自证','敏感','和解','独立','主见','拖延','手机','沉迷')
  '人生统筹' = @('人生','命运','阶层','底层','社会','资源','阶段','长期','十年','30岁','35岁','40岁','中年','年轻人','忠告','真相','陷阱','指南','语录','支线','主线','统筹')
}
$order = @('身体与精力','沟通与关系','工作与职业','商业与赚钱','思考与决策','心理与行动','人生统筹')

function Classify($text) {
  foreach ($dom in $order) {
    foreach ($k in $rules[$dom]) {
      if ($text -like "*$k*") { return $dom }
    }
  }
  return '待归位'
}

$rows = New-Object System.Collections.Generic.List[object]
$i = 0
foreach ($r in ($d | Sort-Object file)) {
  $i++
  $text = $r.file + ' ' + $r.root
  $dom = Classify $text
  $branches = @($r.branches | Select-Object -Skip 1 | Select-Object -First 6 | ForEach-Object {
    $t = ($_ -replace '\s+', ' ').Trim()
    if ($t.Length -gt 20) { $t = $t.Substring(0, 20) + '…' }
    $t
  })
  $rows.Add([pscustomobject]([ordered]@{
    '编号'     = ('M{0:D3}' -f $i)
    '建议域'   = $dom
    '文件名'   = $r.file
    '根主题'   = (($r.root -replace '\s+', ' ').Trim())
    '一级分支' = ($branches -join ' / ')
    '节点数'   = $r.nodes
    '深度'     = $r.depth
    '字数'     = $r.textLen
  }))
}

$csv = Join-Path $root 'mindmaps\01_思维导图索引.csv'
$rows | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding UTF8
$rows | Group-Object '建议域' | Sort-Object Count -Descending | Select-Object Name,Count | Format-Table -AutoSize | Out-String -Width 100
"rows=$($rows.Count) -> $csv"
