/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings, SettingsStore } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    fixBlockedEmbeds: {
        type: OptionType.BOOLEAN,
        displayName: "恢复被禁止的嵌入",
        description: "恢复因 UMG 等限制而无法在 Discord 中播放的视频",
        default: true,
        restartNeeded: true
    },
    blockAds: {
        type: OptionType.BOOLEAN,
        displayName: "屏蔽广告",
        description: "屏蔽 YouTube 嵌入播放器和 WatchTogether 中的广告。受 YouTube 的反广告拦截措施影响，视频可能需要几秒才会开始加载",
        default: true
    }
});

const { plugins } = SettingsStore.plain;
const { BetterYouTubeEmbeds, FixYoutubeEmbeds, YoutubeAdblock } = plugins;
if (!BetterYouTubeEmbeds && (FixYoutubeEmbeds?.enabled || YoutubeAdblock?.enabled)) {
    plugins.BetterYouTubeEmbeds = { enabled: true };
    SettingsStore.markAsChanged();
}

export default definePlugin({
    name: "BetterYouTubeEmbeds",
    description: "拦截广告并解除 UMG 播放限制",
    tags: ["Media", "Utility"],
    searchTerms: ["YoutubeAdblock", "FixYoutubeEmbeds"],
    authors: [Devs.coolelectronics, Devs.ImLvna, Devs.Ven],
    requiresRestart: true,
    settings
});
