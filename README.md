# 計算機（DeepSeek Harness 外掛）

[![check](https://github.com/TW199501/dsh-calculator/actions/workflows/check.yml/badge.svg)](https://github.com/TW199501/dsh-calculator/actions/workflows/check.yml)

在 DSH 左側欄加入 **計算機** 入口；點開後在中央區域開啟獨立頁面，不佔用對話、也不需要先開工作階段。同一頁就能輸入算式、看即時結果、用螢幕鍵盤操作、把結果收進本次紀錄。

- 套件名稱：`dsh-calculator`。
- 支援 `+ − × ÷`、餘數 `%`、次方 `^`、括號與小數；`× ÷ −` 與全形數字、括號也能輸入。
- 內建 5×5 螢幕鍵盤（滑鼠、觸控、鍵盤皆可）：`AC` 清除、`⌫` 退格、`=` 記錄。
- 即時結果、複製結果、最多 20 筆紀錄（保留到 DSH 重啟；切換頁面不會消失）。
- 介面文字有英文、簡體中文、繁體中文三份字典。
- 沒有相依套件、沒有建置步驟、沒有安裝腳本，只有預先打包好的 `client.js`。

## 安裝

### 方式 A：從 GitHub 安裝（推薦）

- **圖形介面**：外掛頁（側邊欄 Plugins）→ **新增外掛** → 在「包名或地址」貼上
  `https://github.com/TW199501/dsh-calculator`
- **命令列**：

  ```sh
  dsh plugin --profile desktop add github:TW199501/dsh-calculator#v1.0.0
  ```

  帶 tag 會固定在那個版本；省略 `#<tag>` 則跟 `main` 的最新內容（`main` 只從 `release` 快轉，兩者內容一致）。

  想完全固定也可以釘 commit：

  ```sh
  dsh plugin --profile desktop add github:TW199501/dsh-calculator#<40 字元 commit>
  ```

安裝後 `dsh.profile.bundles` 會自動列出此外掛，重新載入頁面後左側欄出現計算機圖示。本套件沒有 `prepare`／`build` 腳本，所以**不需要**在 `pnpm-workspace.yaml` 允許任何建置腳本。

### 方式 B：本機目錄

```sh
dsh plugin --profile desktop add /absolute/path/to/dsh-calculator
```

或在介面的 **新增外掛** 填入該目錄的絕對路徑。目錄形式是 link 安裝，改檔即生效。

### 方式 C：打包成 tarball

```sh
pnpm pack            # 產生 dsh-calculator-1.0.0.tgz（內容由 package.json 的 files 決定）
dsh plugin --profile desktop add ./dsh-calculator-1.0.0.tgz
```

## 使用

1. 點左側欄的**計算機**圖示。寬側欄會顯示「計算機」，收合時以 tooltip 顯示。
2. 在輸入框打字，或用螢幕鍵盤點按。
3. 結果會隨輸入即時顯示；按 **Enter**、鍵盤上的 **=** 或 **記錄** 會把結果收進下方紀錄。
4. 點任一筆紀錄可重用該算式；**清除紀錄** 清空列表；**複製結果** 把目前顯示的值放進剪貼簿。
5. 回對話：點左側欄任一會話列即可（與內建「外掛」「排程」頁相同，不另設返回按鈕）。

### 鍵盤配置

```
AC   (    )    ⌫    %
7    8    9    ÷    ^
4    5    6    ×    =
1    2    3    −    =
0    0    .    +    =
```

`0` 佔兩格，`=` 縱跨最後三列。數字是一般文字色、運算鍵用強調色、功能鍵為淡底；每個鍵都有 hover、按下與 focus-visible 狀態。用滑鼠或觸控按鍵後焦點回到輸入框，可直接繼續打字；用鍵盤或輔助科技啟動時焦點留在按鍵上，Tab + Enter 可以連續操作。

## 更新

- **換到新版本**：先移除再安裝新的 tag。

  ```sh
  dsh plugin --profile desktop remove dsh-calculator
  dsh plugin --profile desktop add github:TW199501/dsh-calculator#v<新版本>
  ```

- 以完整 40 字元 commit 安裝時，外掛頁的該項目會提供「更新」，可換到指定的新 commit。

## 移除

```sh
dsh plugin --profile desktop remove dsh-calculator
```

移除後左側欄的計算機入口與頁面一起消失；紀錄只存在記憶體，不會留下檔案。

## 限制

- 紀錄只存在外掛記憶體：切換頁面不會消失，但 DSH 重啟後清空，也不會寫入會話。
- 只支援四則運算、餘數、次方與括號；`sqrt`、`sin` 等函式不支援。
- `%` 是**取餘數**（`7 % 3 = 1`），不是百分比。
- 頁面不綁定會話，不讀寫對話內容。

## 目錄結構

| 路徑 | 說明 |
|---|---|
| `client.js` | 外掛本體：側欄入口、主區域頁面、算式解析器、螢幕鍵盤、外掛層級紀錄（已預先打包，安裝時不需建置） |
| `index.js`、`cordis.patch.yml` | Host 半與 bundle 層；Host 半不做事，行為都在 `client.js` |
| `locale/*.json` | 外掛管理頁的顯示文字（`en`、`zh`、`zh-TW`） |
| `icon.svg` | 外掛清單圖示 |
| `tools/` | 驗證、打包檢查與發佈腳本，**不會被打包**給使用者 |
| `BRANCHING.md` | 分支規範（elf-team-rule 第 3 種：自有專案） |
| `.github/workflows/check.yml` | CI：語法、bundle 靜態檢查、Client 契約、打包內容、SVG、tag 對應 |

## 開發與驗證

```sh
node --check client.js             # 語法
node tools/verify-bundle.mjs       # manifest／patch／locale metadata／icon／client 身分
node tools/check-client.mjs        # 在樁環境載入 client.js，驗證解析器、鍵盤、字典、註冊契約與紀錄
node tools/check-pack.mjs          # 打包內容正好是執行期檔案（tools/、.github/ 不會混進去）
node tools/release.mjs --dry-run   # 版本／tag 對應檢查（不建立 tag）
```

CI 在 `main`／`dev` 的 push、pull request 與 `v*` tag 時執行以上檢查，另加 SVG 的 XML 解析；推送 `v*` tag 時再驗證 tag 與 `package.json` 版本一致。壞掉的 JSON、空字串、不平衡的佔位符、漏打包的檔案或打錯的 tag 都會被擋下。

## 分支與發佈

本 repo 依 elf-team-rule **第 3 種（自有專案）** 運作，詳見 [BRANCHING.md](BRANCHING.md)：

- `main`：主庫，只從 `release` 快轉，不在上面提交。
- `dev`：整合分支，只接受開發分支的 PR 合併。
- `release`：唯一的穩定版，只從測過的 `dev` 快轉。
- 開發分支：`feat/*`、`fix/*`、`docs/*`、`chore/*`、`test/*`，從 `dev` 開出。

發佈：

```sh
node tools/release.mjs --dry-run   # 確認會打哪個 tag
node tools/release.mjs             # 驗證後建立 v<package.json 版本>
git push origin release            # 先 release
git push origin main               # 再 main（快轉）
git push origin v<版本>            # 最後 tag
```

## 授權

本套件以 MIT 授權釋出，詳見 [LICENSE](LICENSE)。
