# 計算機（DeepSeek Harness 外掛）

[![check](https://github.com/TW199501/dsh-calculator/actions/workflows/check.yml/badge.svg)](https://github.com/TW199501/dsh-calculator/actions/workflows/check.yml)

在 DSH 左側欄加入 **計算機** 入口；點開後在中央區域開啟獨立頁面，不佔用對話、也不需要先開工作階段。同一頁就能輸入算式、看即時結果、用螢幕鍵盤操作，並在右側保留每次計算的過程與結果。

- 套件名稱：`dsh-calculator`。
- 支援 `+ − × ÷`、百分比 `%`、取餘數 `mod`、次方 `^`、括號與小數；`* x X ×`、`/ ÷` 與全形字元都能輸入。
- 加減百分比採一般計算機慣例：`100 + 5% = 105`、`100 - 5% = 95`；乘法與除法則是 `105 × 5% = 5.25`、`200 / 5% = 4000`。
- 內建 5×5 螢幕鍵盤（滑鼠、觸控、鍵盤皆可）：`AC` 清除、`⌫` 退格、`=` 記錄；`%` 鍵插入百分比。
- 左欄算式與鍵盤、右欄「計算過程與結果」：每筆顯示完整算式、展開過程與結果，可點擊重用、單獨複製，也能清除全部。
- 顯示設定：小數位數（整數～4 位、不限制）與進位方式（四捨五入／無條件進位／無條件捨去）。
- 即時結果、複製結果、最多 20 筆紀錄（保留到 DSH 重啟；切換頁面不會消失）。
- 介面文字有英文、簡體中文、繁體中文三份字典。
- 沒有相依套件、沒有建置步驟、沒有安裝腳本，只有預先打包好的 `client.js`。

## 安裝

### 方式 A：桌面版圖形介面（推薦，不需要命令列）

DeepSeek Harness 桌面版內建外掛管理，整個流程都在 App 裡完成：

1. 開啟桌面版，點左側欄的 **外掛**。
2. 按右上角的 **新增外掛**，選擇 **安裝第三方外掛**（支援 npm 包、Git 倉庫和本地目錄）。
3. 在「包名或地址」欄位填入來源：
   - **GitHub（推薦）**：貼上 `https://github.com/TW199501/dsh-calculator`；要固定版本可加 tag，例如 `https://github.com/TW199501/dsh-calculator#v1.1.0`。
   - **本機目錄**：貼上你 clone 下來的目錄絕對路徑，例如 `/Users/you/dsh-calculator`（link 安裝，改檔即生效）。
4. 按 **安裝**，等待「外掛安裝中…」變成「已安裝」。
5. 安裝完成後外掛通常會自動啟用；若清單顯示未啟用，切換到 **啟用**。
6. 回到左側欄，計算機圖示應已出現；看不到時按外掛頁的 **重新整理**，或重新載入頁面（⌘R）。

> 桌面版不需要開啟終端機。下面兩種方式只適用於有安裝 DSH CLI（`dsh` 指令）的環境。

### 方式 B：命令列（GitHub 或本機目錄）

GitHub：

```sh
dsh plugin --profile desktop add github:TW199501/dsh-calculator#v1.1.0
```

帶 tag 會固定在那個版本；省略 `#<tag>` 則跟 `main` 的最新內容（`main` 只從 `release` 快轉，兩者內容一致）。想完全固定也可以釘 commit：

```sh
dsh plugin --profile desktop add github:TW199501/dsh-calculator#<40 字元 commit>
```

本機目錄：

```sh
dsh plugin --profile desktop add /absolute/path/to/dsh-calculator
```

目錄形式是 link 安裝，改檔即生效。

### 方式 C：打包成 tarball

```sh
pnpm pack            # 產生 dsh-calculator-1.1.0.tgz（內容由 package.json 的 files 決定）
dsh plugin --profile desktop add ./dsh-calculator-1.1.0.tgz
```

本套件沒有 `prepare`／`build` 腳本，所以不需要在 `pnpm-workspace.yaml` 允許任何建置腳本。

## 使用

1. 點左側欄的**計算機**圖示。寬側欄會顯示「計算機」，收合時以 tooltip 顯示。
2. 在左欄輸入框打字，或用螢幕鍵盤點按；結果會隨輸入即時顯示。
3. 按 **Enter**、鍵盤上的 **=** 或 **記錄** 會把這次計算收進右欄「計算過程與結果」。
4. 右欄每筆顯示完整算式、展開後的計算過程與結果；點整筆可把算式帶回輸入框，右側的複製圖示可單獨複製該筆結果。
5. 右欄上方的齒輪開啟 **顯示設定**（小數位數、進位方式），垃圾桶是 **清除全部**；沒有紀錄時顯示提示文字。
6. 回對話：點左側欄任一會話列即可（與內建「外掛」「排程」頁相同，不另設返回按鈕）。

### 鍵盤配置

```
AC   (    )    ⌫    %
7    8    9    ÷    ^
4    5    6    ×    =
1    2    3    −    =
0    0    .    +    =
```

`0` 佔兩格，`=` 縱跨最後三列。`%` 是百分比後綴，取餘數請輸入 `mod`（例如 `10 mod 3`）。數字是一般文字色、運算鍵用強調色、功能鍵為淡底；每個鍵都有 hover、按下與 focus-visible 狀態。用滑鼠或觸控按鍵後焦點回到輸入框，可直接繼續打字；用鍵盤或輔助科技啟動時焦點留在按鍵上，Tab + Enter 可以連續操作。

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

- 紀錄與顯示設定都只存在外掛記憶體：切換頁面不會消失，但 DSH 重啟後清空／回到預設，也不會寫入會話。
- 只支援四則運算、百分比、取餘數、次方與括號；`sqrt`、`sin` 等函式不支援。
- `%` 是**百分比**後綴（`5% = 0.05`）；取餘數要用 `mod`（`10 mod 3 = 1`）。
- 頁面不綁定會話，不讀寫對話內容。

## 目錄結構

| 路徑 | 說明 |
|---|---|
| `client.js` | 外掛本體：側欄入口、兩欄主區域頁面、算式解析器、螢幕鍵盤、計算過程面板、顯示設定與外掛層級紀錄（已預先打包，安裝時不需建置） |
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
node tools/check-client.mjs        # 在樁環境載入 client.js，驗證解析器、格式化、鍵盤、字典、註冊契約、歷史與顯示設定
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
- 開發分支推上去後對 `dev` 開 PR；**PR 由維護者合併**，AI 助手只開 PR，不自行合併。

發佈：

```sh
node tools/release.mjs --dry-run   # 確認會打哪個 tag
node tools/release.mjs             # 驗證後建立 v<package.json 版本>
git push origin release            # 先 release
git push origin main               # 再 main（快轉）
git push origin v<版本>            # 最後 tag
gh release create v<版本> --title v<版本> --generate-notes   # 建立 GitHub Release
```

推送 tag 不會自動產生 GitHub Release，最後一步要明確建立。

## 授權

本套件以 MIT 授權釋出，詳見 [LICENSE](LICENSE)。
