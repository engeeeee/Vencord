/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export default definePluginSettings({
    notices: {
        type: OptionType.BOOLEAN,
        displayName: "顶部横幅",
        description: "被移除时，也在屏幕顶部显示通知横幅，以免错过通知。",
        default: false
    },
    offlineRemovals: {
        type: OptionType.BOOLEAN,
        displayName: "离线期间的移除",
        description: "如果你在离线期间被移除，则在 Discord 启动时通知你。",
        default: true
    },
    friends: {
        type: OptionType.BOOLEAN,
        displayName: "好友",
        description: "被好友移除时通知",
        default: true
    },
    friendRequestCancels: {
        type: OptionType.BOOLEAN,
        displayName: "撤回的好友请求",
        description: "好友请求被撤回时通知",
        default: true
    },
    servers: {
        type: OptionType.BOOLEAN,
        displayName: "服务器",
        description: "被移出服务器时通知",
        default: true
    },
    groups: {
        type: OptionType.BOOLEAN,
        displayName: "群聊",
        description: "被移出群聊时通知",
        default: true
    }
});
