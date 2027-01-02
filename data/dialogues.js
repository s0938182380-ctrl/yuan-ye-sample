// NPC 固定對話表（P1-4.1）：每個 NPC 都可點開對話；有任務流程者走既有流程
// （萊恩 not_started 走 game.js 引導對話接任務；小葵為任務「下一步」指向對象），
// 其餘給固定對話 1–2 句，內容對齊「風與鐘」世界觀、繁中台灣口語。對話文字一律放本表、不寫死 game.js。
// knight 欄位：linesActive＝任務進行中回訪、linesDone＝任務完成後回訪（not_started 不用本表）。
// P1-4.8 修訂：巴頓第二句原為「SP 不夠別硬闖」——聖元 22:43 裁決普攻不扣 SP 後，
// 分區提醒改箭矢口徑，本句同步改為「箭帶不夠…回城補滿再去」；莉莉亞／休息中的弓手的
// SP 句屬坐下回復教學（REST_TICK 機制仍在、SP 供未來技能），照原句保留。
(function (root) {
  const DIALOGUES = {
    knight: {
      id: 'knight', name: '見習騎士・萊恩',
      linesActive: [
        '風鈴柱就在廣場東緣，金色鈴鐺掛著的那根柱子就是了。',
        '走到柱子旁邊站一下，聽它響一聲，回來我就知道你辦到了。'
      ],
      linesDone: [
        '聽到了吧？那聲風鈴，整座城都跟著醒過來了。',
        '接下來去找賣花女孩・小葵吧，她那邊正缺人手，看到你一定很開心。'
      ]
    },
    healer: {
      id: 'healer', name: '治癒師・莉莉亞',
      lines: [
        '鐘聲還在響的時候，傷口就好得快。累了就坐下來歇會兒，SP 會自己慢慢回來。',
        '教堂這邊安靜，風鈴的聲音聽得最清楚——我每天都在這裡聽著鐘聲顧大家。'
      ]
    },
    merchant: {
      id: 'merchant', name: '商人・柯琳',
      lines: [
        '走過路過進來看一下！我的貨都是跟著商隊，從鐘塔那條路一車一車運進來的。',
        '等鐘聲再響亮一點，我這攤子就正式開張——到時候第一個通知你。'
      ]
    },
    guard: {
      id: 'guard', name: '衛兵・巴頓',
      lines: [
        '城門有我守著，你放心去練功。記住：聽得到鐘聲的方向，就是回家的方向。',
        '先說好，刺殼窪地那邊的蟲殼硬得很，箭帶不夠就別硬闖——回城補滿再去，城門有我守著。'
      ]
    },
    flower: {
      id: 'flower', name: '賣花女孩・小葵',
      lines: [
        '啊，是你！萊恩大哥說會有新旅人來。我的花都是清晨在青嵐草坡採的，沾著鐘露，特別香。',
        '最近訂花環的人多，我都快忙不過來了……等我忙完這攤，再請你幫我喔。'
      ]
    },
    traveler: {
      id: 'traveler', name: '旅人・羅安',
      lines: [
        '我從北邊一路走來，沿路的鐘塔一座比一座安靜……只有這裡的風鈴，還在響。',
        '旅人啊，記得：鐘聲傳得到的地方，就是回家的路。走遠了，就回頭聽一聽。'
      ]
    },
    sitting_archer: {
      id: 'sitting_archer', name: '休息中的弓手',
      lines: [
        '噓——坐著的時候，風會自己把 SP 送回來。急著站起來，就什麼都沒了。',
        '我？我在等一陣好風。射箭的人啊，要先學會等風。'
      ]
    },
    patrol: {
      id: 'patrol', name: '巡邏衛兵・歐文',
      lines: [
        '巡邏中。廣場到南門這條大道，我一天要走上二十趟，閉著眼睛都不會迷路。',
        '夜裡的鐘聲最清楚，守夜的時候聽著，一點都不無聊。'
      ]
    },
    villager: {
      id: 'villager', name: '村民・梅伊',
      lines: [
        '晚風客棧的湯又燉上了，聞到香味就知道——該回家吃飯囉。',
        '我家那小子說長大要去敲創世之鐘，你說，他是不是在作夢？'
      ]
    }
  };
  root.YY_TABLES = root.YY_TABLES || {};
  root.YY_TABLES.dialogues = DIALOGUES;
  if (typeof module !== 'undefined' && module.exports) module.exports = DIALOGUES;
})(typeof window !== 'undefined' ? window : globalThis);
