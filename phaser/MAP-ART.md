# 地點美術接入

把新背景圖放進 `phaser/assets/`，在 `manifest.json` 新增 `locations` 區塊。建議橫式 16:9，場景插畫不要畫入遊戲按鈕或可操作角色。

| 地點 | 素材鍵 |
| --- | --- |
| 老街便利商店 | convenience |
| 雞湯研究所 | soup-lab |
| 狗嘴訓練館 | coach-gym |
| 羽球館 | badminton |
| 風獅爺秘境 | wind-lion |
| 狐狸籃球場 | fox-court |
| 海邊存檔點 | sea |
| 後續新增地點的預設圖 | default |

例如 `"locations": {"convenience": "convenience.webp", "default": "default.webp"}`。

海邊沿用現有背景直到提供替換圖。其他地點可使用不帶人物的預設圖，沒有設定時呈現純色底。基地的「小島地點」可進入各地點。角色交換事務所是素材規劃項目，未列為 V6.3.1 小島入口。百日跑步、古都半馬、小金門環島等基地玩法另行管理。新地點加入 `src/locations.js`；若要在雙人模式共用，也需要列入資料庫允許的場景 ID。
