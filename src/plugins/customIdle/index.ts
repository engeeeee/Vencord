/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { currentNotice, NoticeColors, noticesQueue, showNotice } from "@api/Notices";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { makeRange, OptionType } from "@utils/types";
import { FluxDispatcher } from "@webpack/common";

const settings = definePluginSettings({
    idleTimeout: {
        displayName: "闲置超时",
        description: "经过多少分钟无操作后进入闲置状态（设为 0 可关闭自动闲置）",
        type: OptionType.SLIDER,
        markers: makeRange(0, 60, 5),
        default: 10,
        stickToMarkers: false,
        restartNeeded: true // Because of the setInterval patch
    },
    remainInIdle: {
        displayName: "保持闲置",
        description: "返回 Discord 时继续保持闲置，直到你确认恢复在线",
        type: OptionType.BOOLEAN,
        default: true
    }
});

export default definePlugin({
    name: "CustomIdle",
    description: "可自定义 Discord 进入闲置状态前的等待时间，也可关闭自动闲置",
    tags: ["Activity", "Customisation"],
    authors: [Devs.newwares],
    settings,
    patches: [
        {
            find: 'type:"IDLE",idle:',
            replacement: [
                {
                    // FIXME: Stable compat: (?:\i\.\i|6e5), keep only 6e5
                    match: /(?<=Date\.now\(\)-\i>)(?:\i\.\i|6e5)\|\|/,
                    replace: "$self.getIdleTimeout()||"
                },
                {
                    // FIXME: Stable compat: (?:\i\.\i|6e5), keep only 6e5
                    match: /Math\.min\((\i\*\i\.\i\.\i\.SECOND),(?:\i\.\i|6e5)\)/,
                    replace: "$1" // Decouple idle from afk (phone notifications will remain at user setting or 10 min maximum)
                },
                {
                    match: /\i\.\i\.dispatch\({type:"IDLE",idle:!1}\)/,
                    replace: "$self.handleOnline()"
                }
            ]
        }
    ],

    handleOnline() {
        if (!settings.store.remainInIdle) {
            FluxDispatcher.dispatch({
                type: "IDLE",
                idle: false
            });
            return;
        }

        const backOnlineMessage = "欢迎回来！点击按钮恢复在线，或点击关闭图标保持闲置，直到重新加载。";
        if (
            currentNotice?.message === backOnlineMessage ||
            noticesQueue.some(notice => notice.message === backOnlineMessage)
        ) return;

        showNotice({
            message: backOnlineMessage,
            buttonText: "退出闲置",
            color: NoticeColors.DEFAULT,
            callback({ dismiss }) {
                dismiss();
                FluxDispatcher.dispatch({
                    type: "IDLE",
                    idle: false
                });
            }
        });
    },

    getIdleTimeout() { // milliseconds, default is 6e5
        const { idleTimeout } = settings.store;
        return idleTimeout === 0 ? Infinity : idleTimeout * 60000;
    }
});
