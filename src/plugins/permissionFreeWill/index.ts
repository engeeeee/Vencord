/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    lockout: {
        type: OptionType.BOOLEAN,
        default: true,
        displayName: "跳过权限锁定防护",
        description: "跳过系统防止你失去访问权限的提示（“Pretty sure you don't want to do this”）",
        restartNeeded: true
    },
    onboarding: {
        type: OptionType.BOOLEAN,
        default: true,
        displayName: "跳过新成员引导要求",
        description: "跳过新成员引导要求（“Making this change will make your server incompatible […]”）",
        restartNeeded: true
    }
});

export default definePlugin({
    name: "PermissionFreeWill",
    description: "关闭频道权限管理的客户端限制。",
    tags: ["Servers", "Roles"],
    authors: [Devs.lewisakura],

    patches: [
        // Permission lockout, just set the check to true
        {
            find: "#{intl::STAGE_CHANNEL_CANNOT_OVERWRITE_PERMISSION}",
            replacement: [
                {
                    match: /case"DENY":.{0,50}if\((?=\i\.\i\.can)/,
                    replace: "$&true||"
                }
            ],
            predicate: () => settings.store.lockout
        },
        // Onboarding, same thing but we need to prevent the check
        {
            find: "#{intl::ONBOARDING_CHANNEL_THRESHOLD_WARNING}",
            replacement: [
                {
                    // FIXME: Stable compat: (?: \i)?
                    match: /async function(?: \i)?\(\i,\i\){(?=.{0,60}?removingView:)/,
                    replace: "$&return true;"
                },
                {
                    // FIXME: Stable compat: (?: \i)?
                    match: /async function(?: \i)?\(\i,\i,\i\){(?=.{0,80}?\.permissionOverwrites)/,
                    replace: "$&return true;"
                },
            ],
            predicate: () => settings.store.onboarding
        }
    ],
    settings
});
