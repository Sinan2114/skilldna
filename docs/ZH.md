![SkillDNA](banner.png)

[English](../README.md) · [Türkçe](TR.md) · 简体中文

# 把纠正变成可以复用的技能

例如，你希望新游戏默认使用 Three.js。后来你发现摄像机穿墙，可以请助手在同一个技能中加入转角测试。单次例外不会改变默认选择。

![SkillDNA](workflow.gif)

## 一次安装，在所有项目中使用

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --global
node "$HOME/.skilldna/app/bin/skilldna.mjs" review
```

[一次安装，在所有项目中使用 · CLI](LEARNING.md#one-profile-for-this-computer)

## 安装独立技能

在项目目录运行下面的命令。需要 Node.js 和 npm。

```sh
npx skills add winzysss/skilldna --skill skilldna
```

Claude Code → `/skilldna` · Codex → `$skilldna`

调用技能时，助手会根据当前对话起草 SKILL.md。请检查适用范围，并自行安装草稿。

## 可选的自动草稿

如需自动检测，请在可信项目中改用以下命令。需要 Node.js 20+。

```sh
npx --yes github:winzysss/skilldna#v0.4.0 init --auto
```

启用 `--auto` 后，助手可以在验证修复后自动保存草稿。本地反馈模板支持英语和土耳其语。请在启用前审核草稿。

重启助手，在 Codex 中使用 /hooks 检查并确认。打开本地审核界面，核对后再批准。英文、土耳其文、德文、西班牙文和法文支持短语检测。中文可以使用下面的自定义语法。

> DNA: 创建浏览器游戏 :: 默认使用 Three.js; 测试转角处的镜头

```sh
node .skilldna/app/bin/skilldna.mjs review
```

模型不会重新训练。草稿以明文保存在项目中。不要提交私人信息。

[贡献一对虚构示例](../CONTRIBUTING.md) · [CLI](LEARNING.md) · [MIT](../LICENSE)
