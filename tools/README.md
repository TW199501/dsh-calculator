# 驗證與發佈工具

這個目錄**不會被打包**給使用者：套件只出 `index.js`、`client.js`、`cordis.patch.yml`、`locale/`、`icon.svg`、`README.md` 與 `LICENSE`。CI 與發佈流程都會先跑這裡的腳本。

## 指令

```sh
node tools/verify-bundle.mjs    # manifest／patch／locale metadata／icon／client 身分
node tools/check-client.mjs     # 在樁環境載入 client.js，驗證解析器、鍵盤、字典、註冊契約與紀錄
node tools/check-pack.mjs       # npm pack 的內容正好是執行期檔案（tools/、.github/ 不會混進去）
node tools/release.mjs --dry-run  # 版本／tag 對應檢查，不建立 tag
node tools/release.mjs            # 驗證後建立 v<package.json 版本>
node tools/release.mjs --check    # CI 用：tag 必須等於 v<package.json 版本>
```

`check-pack.mjs` 使用 `npm pack --dry-run --json`（與 pnpm 對 git 安裝套件的打包規則一致），需要 `npm`；其餘只需要 Node。

## 檔案角色

| 檔案 | 作用 |
|---|---|
| `verify-bundle.mjs` | 靜態檢查 `package.json` 的匯出／`files`／`dsh` 接線、`cordis.patch.yml` 插入的列、三個 locale 的 `meta.title`／`description`、icon 限制、`client.js` 的模組 id 與標記 |
| `check-client.mjs` | 用 `window.__ModuleLoader__` 樁載入 `client.js`，驗證算式解析（百分比、`mod`、錯誤位置與代碼）、格式化與進位設定、鍵盤格線、三語字典、`main`／`sidebar.panellist` 註冊、外掛層級歷史與顯示設定 |
| `check-pack.mjs` | 斷言打包內容包含所有執行期檔案與 `LICENSE`，且不含 `tools/`、`.github/` |
| `release.mjs` | 先跑 `verify-bundle` 與 `check-client`，再建立 annotated tag `v<版本>`；`--check` 供 CI 驗證 tag 與版本一致 |

## 發佈流程

版本號是外掛自身的語意化版本（`package.json` 的 `version`），與 DSH 的版本無關。要發版時：

```sh
node tools/release.mjs --dry-run   # 先看會打哪個 tag
node tools/release.mjs             # 驗證後建立 tag（工作區需乾淨）
git push origin release            # 先快轉 release
git push origin main               # 再快轉 main（release → main）
git push origin v<版本>            # 最後推 tag
gh release create v<版本> --title v<版本> --generate-notes   # 建立 GitHub Release
```

推送 tag 只會建立 tag，不會自動產生 GitHub Release；最後一步要明確建立。

改動請走開發分支並對 `dev` 開 PR（見 [BRANCHING.md](../BRANCHING.md)）；PR 由維護者合併，AI 助手只開 PR，不自行合併。不要在 `main`、`release` 上提交。CI 在推送 `v*` tag 時會跑 `release.mjs --check`，tag 與 `package.json` 版本不一致就失敗。

## 維護提示

- 新增按鍵或調整鍵盤：`client.js` 的 `KEYPAD` 與 `grid-template-areas` 必須同名；`check-client.mjs` 會比對。
- 調整解析器：`evaluateExpression` 回傳 `{ value, normalized, expanded }`；錯誤請帶 `code` 與 `params.position`，`check-client.mjs` 會逐項比對。
- 新增介面文字：`client.js` 的 `en`／`zh`／`zh-TW` 三份字典要同步，`check-client.mjs` 會檢查 key 對齊與 `{placeholder}` 一致。
- 新增檔案：記得更新 `package.json` 的 `files`，再跑 `check-pack.mjs`。
