/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import { OptionType } from "@utils/types";

import { VoiceSettingSection } from "./VoiceSetting";

export const getDefaultVoice = () => window.speechSynthesis?.getVoices().find(v => v.default);

export function getCurrentVoice(voices = window.speechSynthesis?.getVoices()) {
    if (!voices) return undefined;

    if (settings.store.voice) {
        const voice = voices.find(v => v.voiceURI === settings.store.voice);
        if (voice) return voice;

        new Logger("VcNarrator").error(`Voice "${settings.store.voice}" not found. Resetting to default.`);
    }

    const voice = voices.find(v => v.default);
    settings.store.voice = voice?.voiceURI;
    return voice;
}

export const settings = definePluginSettings({
    voice: {
        type: OptionType.COMPONENT,
        component: VoiceSettingSection,
        get default() {
            return getDefaultVoice()?.voiceURI;
        }
    },
    volume: {
        type: OptionType.SLIDER,
        displayName: "播报音量",
        description: "播报音量",
        default: 1,
        markers: [0, 0.25, 0.5, 0.75, 1],
        stickToMarkers: false
    },
    rate: {
        type: OptionType.SLIDER,
        displayName: "播报速度",
        description: "播报速度",
        default: 1,
        markers: [0.1, 0.5, 1, 2, 5, 10],
        stickToMarkers: false
    },
    sayOwnName: {
        displayName: "播报自己的名字",
        description: "播报自己的名字",
        type: OptionType.BOOLEAN,
        default: false
    },
    latinOnly: {
        displayName: "仅播报拉丁字符",
        description: "播报名之前先移除其中的非拉丁字符",
        type: OptionType.BOOLEAN,
        default: false
    },
    joinMessage: {
        type: OptionType.STRING,
        displayName: "加入频道时播报",
        description: "加入频道时播报的内容",
        default: "{{USER}} joined"
    },
    leaveMessage: {
        type: OptionType.STRING,
        displayName: "离开频道时播报",
        description: "离开频道时播报的内容",
        default: "{{USER}} left"
    },
    moveMessage: {
        type: OptionType.STRING,
        displayName: "切换频道时播报",
        description: "切换频道时播报的内容",
        default: "{{USER}} moved to {{CHANNEL}}"
    },
    muteMessage: {
        type: OptionType.STRING,
        displayName: "静音时播报",
        description: "静音时播报的内容（目前仅对自己生效）",
        default: "{{USER}} muted"
    },
    unmuteMessage: {
        type: OptionType.STRING,
        displayName: "取消静音时播报",
        description: "取消静音时播报的内容（目前仅对自己生效）",
        default: "{{USER}} unmuted"
    },
    deafenMessage: {
        type: OptionType.STRING,
        displayName: "拒听时播报",
        description: "拒听时播报的内容（目前仅对自己生效）",
        default: "{{USER}} deafened"
    },
    undeafenMessage: {
        type: OptionType.STRING,
        displayName: "取消拒听时播报",
        description: "取消拒听时播报的内容（目前仅对自己生效）",
        default: "{{USER}} undeafened"
    }
});
