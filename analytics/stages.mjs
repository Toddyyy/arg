export const stages = [
  ['opening', '进入游戏开场', '访问'],
  ['bands', '进入乐队联盟公众号', '访问'],
  ['rehearsal', '进入排练房预约', '访问'],
  ['notice', '打开取消演出通知', '访问'],
  ['memorial', '进入追忆页面', '访问'],
  ['forum', '进入火缘社区', '访问'],
  ['login_zoey', '登录zoey', '解谜'],
  ['login_xuan', '登录xuan', '解谜'],
  ['monitor_outside', '解锁室外监控', '解谜'],
  ['egg_naiwa', '找到“奶娃”彩蛋', '彩蛋'],
  ['egg_jiaoda', '找到“交大”彩蛋', '彩蛋'],
  ['lab_unlocked', '解开水声实验室密码', '解谜'],
  ['daw_solved', '解开DAW谜题', '解谜'],
  ['monitor', '进入监控页面', '访问'],
  ['monitor_history', '通过历史监控验证', '解谜'],
  ['monitor_recent', '解锁近期监控', '解谜'],
  ['equipment_borrowed', '完成设备借用', '剧情'],
  ['lab_correspondence', '实验室查看到往来记录', '剧情'],
  ['lab_meeting', '实验室查看到会议记录', '剧情'],
  ['library', '进入图书馆设备页面', '访问'],
  ['false_ending', '假结局', '剧情'],
  ['false_photo_refresh', '假结局里第一次刷新图片', '剧情'],
  ['true_ending', '真结局', '剧情'],
  ['true_true_ending', '真真结局', '剧情'],
  ['final_thanks', '听到最终回声', '剧情']
];

// Accept queued events from older pages without showing them in the dashboard.
export const legacyStageIds = ['opening_sms', 'poster', 'memorial_unlocked', 'forum_past', 'files', 'lab', 'device_dialogue', 'safe_ending', 'encore_unlocked', 'final_unlocked'];
