/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    reactionCount: {
        displayName: "回应数量",
        description: "可显示的回应数量（0–42）",
        type: OptionType.NUMBER,
        default: 5,
        min: 0,
        max: 42
    },
});

export default definePlugin({
    name: "MoreQuickReactions",
    description: "在悬浮的快速回应菜单中显示更多表情",
    authors: [Devs.iamme],
    tags: ["Emotes", "Reactions", "Customisation", "Shortcuts"],
    settings,

    get reactionCount() {
        return settings.store.reactionCount;
    },

    patches: [
        {
            find: "#{intl::MESSAGE_UTILITIES_A11Y_LABEL}),children",
            replacement: {
                match: /(?<=length>=3\?.{0,40})\.slice\(0,3\)/,
                replace: ".slice(0,$self.reactionCount)"
            }
        }
    ],
});
