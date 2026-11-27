/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    defaultLayout: {
        type: OptionType.SELECT,
        options: [
            { label: "列表", value: 1, default: true },
            { label: "图库", value: 2 }
        ],
        displayName: "默认布局",
        description: "选择论坛的默认布局"
    },
    defaultSortOrder: {
        type: OptionType.SELECT,
        options: [
            { label: "最近活跃", value: 0, default: true },
            { label: "发布时间", value: 1 }
        ],
        displayName: "默认排序",
        description: "选择论坛的默认排序方式"
    }
});

export default definePlugin({
    name: "OverrideForumDefaults",
    description: "可覆盖论坛的默认布局和排序方式，也可单独调整每个频道",
    tags: ["Servers", "Organisation", "Customisation"],
    authors: [Devs.Inbestigator],
    patches: [
        {
            find: "getDefaultLayout(){",
            replacement: [
                {
                    match: /}getDefaultLayout\(\){/,
                    replace: "$&return $self.getLayout();"
                },
                {
                    match: /}getDefaultSortOrder\(\){/,
                    replace: "$&return $self.getSortOrder();"
                }
            ]
        }
    ],

    getLayout: () => settings.store.defaultLayout,
    getSortOrder: () => settings.store.defaultSortOrder,

    settings
});
