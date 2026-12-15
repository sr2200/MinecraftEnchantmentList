# Minecraft Java Edition 26.4 エンチャント一覧

Minecraft Java Edition 26.4（Deep Freeze、2026年12月8日リリース）で使えるエンチャントは全43種類です。

## 凡例

- **最大Lv**：通常の方法で付けられる最大レベル
- **主な対象**：エンチャントテーブルで付けられるアイテム
- **金床のみ**：エンチャントの本と金床でのみ付けられるアイテム
- **競合**：同じアイテムに一緒に付けられないエンチャント
- **宝**：トレジャーエンチャント。エンチャントテーブルには出ず、戦利品・釣り・村人との取引で手に入る
- **呪い**：呪いのエンチャント。砥石では外せない
- 「防具」はヘルメット、チェストプレート、レギンス、ブーツを指す

## 防具

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ダメージ軽減 | Protection | `protection` | IV | 防具、カメの甲羅 | - | 火炎耐性、爆発耐性、飛び道具耐性 | |
| 火炎耐性 | Fire Protection | `fire_protection` | IV | 防具、カメの甲羅 | - | ダメージ軽減、爆発耐性、飛び道具耐性 | |
| 爆発耐性 | Blast Protection | `blast_protection` | IV | 防具、カメの甲羅 | - | ダメージ軽減、火炎耐性、飛び道具耐性 | |
| 飛び道具耐性 | Projectile Protection | `projectile_protection` | IV | 防具、カメの甲羅 | - | ダメージ軽減、火炎耐性、爆発耐性 | |
| 棘の鎧 | Thorns | `thorns` | III | チェストプレート | ヘルメット、レギンス、ブーツ、カメの甲羅 | - | |
| 水中呼吸 | Respiration | `respiration` | III | ヘルメット、カメの甲羅 | - | - | |
| 水中採掘 | Aqua Affinity | `aqua_affinity` | I | ヘルメット、カメの甲羅 | - | - | |
| スニーク速度上昇 | Swift Sneak | `swift_sneak` | III | - | レギンス | - | 宝（古代都市でのみ入手） |
| 落下耐性 | Feather Falling | `feather_falling` | IV | ブーツ | - | - | |
| 水中歩行 | Depth Strider | `depth_strider` | III | ブーツ | - | 氷渡り | |
| 氷渡り | Frost Walker | `frost_walker` | II | - | ブーツ | 水中歩行 | 宝 |
| ソウルスピード | Soul Speed | `soul_speed` | III | - | ブーツ | - | 宝（ピグリンとの物々交換、砦の遺跡で入手） |
| 束縛の呪い | Curse of Binding | `binding_curse` | I | - | 防具、エリトラ、くり抜かれたカボチャ、頭、カメの甲羅 | - | 宝・呪い |

## 近接武器（剣・斧・槍）

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ダメージ増加 | Sharpness | `sharpness` | V | 剣、槍 | 斧 | アンデッド特効、虫特効、防具貫通、重量、水生特効 | |
| アンデッド特効 | Smite | `smite` | V | 剣、槍 | 斧、メイス | ダメージ増加、虫特効、防具貫通、重量、水生特効 | |
| 虫特効 | Bane of Arthropods | `bane_of_arthropods` | V | 剣、槍 | 斧、メイス | ダメージ増加、アンデッド特効、防具貫通、重量、水生特効 | |
| ノックバック | Knockback | `knockback` | II | 剣、槍 | - | - | |
| 火属性 | Fire Aspect | `fire_aspect` | II | 剣、槍 | メイス | - | |
| ドロップ増加 | Looting | `looting` | III | 剣、槍 | - | - | |
| 範囲ダメージ増加 | Sweeping Edge | `sweeping_edge` | III | 剣 | - | - | Java版のみ |
| 突進 | Lunge | `lunge` | III | 槍 | - | - | 1.21.11で追加 |

### 突進（Lunge）の詳細

- 槍でジャブ攻撃をすると前方に飛び出す。速度はレベル1あたり毎秒約9.16ブロック
- 1回使うたびに、レベル×4の消耗度（空腹度）がたまり、耐久値が1減る
- 満腹度が7以上ないと発動しない。乗り物に乗っているとき、エリトラで滑空しているとき、水中では発動しない
- チャージ攻撃では発動しない

## メイス

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 重量 | Density | `density` | V | メイス | - | 防具貫通、ダメージ増加、アンデッド特効、虫特効、水生特効 | 落下攻撃のダメージが上がる |
| 防具貫通 | Breach | `breach` | IV | メイス | - | 重量、ダメージ増加、アンデッド特効、虫特効、水生特効 | 相手の防具の効果を下げる |
| ウィンドバースト | Wind Burst | `wind_burst` | III | - | メイス | - | 宝。落下攻撃の後に上へ跳ね上がる（試練の間の不吉な宝物庫で入手） |

メイスには、金床を使えばアンデッド特効、虫特効、火属性も付けられます。ダメージ増加は付けられません。

## ツール（ツルハシ・シャベル・斧・クワ）

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 効率強化 | Efficiency | `efficiency` | V | ツルハシ、シャベル、斧、クワ | ハサミ | - | |
| シルクタッチ | Silk Touch | `silk_touch` | I | ツルハシ、シャベル、斧、クワ | - | 幸運 | |
| 幸運 | Fortune | `fortune` | III | ツルハシ、シャベル、斧、クワ | - | シルクタッチ | |

## 弓

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 射撃ダメージ増加 | Power | `power` | V | 弓 | - | - | |
| パンチ | Punch | `punch` | II | 弓 | - | - | |
| フレイム | Flame | `flame` | I | 弓 | - | - | |
| 無限 | Infinity | `infinity` | I | 弓 | - | 修繕 | |

## クロスボウ

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 拡散 | Multishot | `multishot` | I | クロスボウ | - | 貫通 | |
| 貫通 | Piercing | `piercing` | IV | クロスボウ | - | 拡散 | |
| 高速装填 | Quick Charge | `quick_charge` | III | クロスボウ | - | - | |

## トライデント

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 忠誠 | Loyalty | `loyalty` | III | トライデント | - | 激流 | |
| 水生特効 | Impaling | `impaling` | V | トライデント | - | ダメージ増加、アンデッド特効、虫特効、重量、防具貫通 | 競合はエンチャント本どうしを金床で合成するときだけ関係する |
| 激流 | Riptide | `riptide` | III | トライデント | - | 忠誠、召雷 | |
| 召雷 | Channeling | `channeling` | I | トライデント | - | 激流 | |

## 釣り竿

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 宝釣り | Luck of the Sea | `luck_of_the_sea` | III | 釣り竿 | - | - | |
| 入れ食い | Lure | `lure` | III | 釣り竿 | - | - | |

## 汎用

| 日本語名 | 英語名 | ID | 最大Lv | 主な対象 | 金床のみ | 競合 | 備考 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 耐久力 | Unbreaking | `unbreaking` | III | 耐久値のある多くのアイテム | ハサミ、火打石と打ち金、盾、ニンジン付きの棒、歪んだキノコ付きの棒、エリトラ、ブラシ | - | |
| 修繕 | Mending | `mending` | I | - | 耐久値のあるすべてのアイテム | 無限 | 宝 |
| 消滅の呪い | Curse of Vanishing | `vanishing_curse` | I | - | ほとんどのツール、武器、防具、コンパスなど | - | 宝・呪い |

## 入手方法のメモ

- トレジャーエンチャント（氷渡り、ソウルスピード、スニーク速度上昇、ウィンドバースト、修繕、束縛の呪い、消滅の呪い）は、エンチャントテーブルでは付けられません。
- ソウルスピード、スニーク速度上昇、ウィンドバーストは、司書の村人との取引では手に入りません。
- 水生特効は、ダメージ増加・アンデッド特効・虫特効・重量・防具貫通と競合します。ただし、両方を付けられる武器はないので、この競合が関係するのはエンチャント本どうしを金床で合成するときだけです。

## 26.4での変更点

26.4では、エンチャントの追加・削除はありません。最大レベル、対象アイテム、競合の変更もありません。変わったのは主にデータパック向けの部分です。

- エンチャント効果 `minecraft:explode` の `small_particle`、`large_particle`、`sound` が省略できるようになった
- `minecraft:frost_walker` の効果：ゲームルール `mob_griefing` が `false` のとき、Mobが装備していてもブロックを変化させなくなった
- エンチャント定義に `location_based_effects` フィールドが追加された
- 必要な情報がない場面では、`minecraft:enchantment_level` がコンパイルエラーになるようになった
- エンチャントテーブルの画面で、マウスとキーボードの操作に関する不具合が直った

## 出典

- [Enchanting – Minecraft Wiki](https://minecraft.wiki/w/Enchanting)
- [Lunge – Minecraft Wiki](https://minecraft.wiki/w/Lunge)
- [Java Edition 26.4 – Minecraft Wiki](https://minecraft.wiki/w/Java_Edition_26.4)
- [Minecraft: Java Edition 26.4 – minecraft.net](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)
