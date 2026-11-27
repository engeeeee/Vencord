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
import { disableStyle, enableStyle } from "@api/Styles";
import { parseUrl } from "@utils/misc";
import { wordsFromPascal, wordsToTitle } from "@utils/text";
import { OptionType } from "@utils/types";

import { shiki } from "./api/shiki";
import { themes } from "./api/themes";
import deviconStyle from "./devicon.css?managed";
import { DeviconSetting, HighlighterSetting } from "./types";

const themeNames = Object.keys(themes) as (keyof typeof themes)[];

export type ShikiSettings = typeof settings.store;
export const settings = definePluginSettings({
    theme: {
        type: OptionType.SELECT,
        displayName: "主题",
        description: "内置主题",
        options: themeNames.map(themeName => ({
            label: wordsToTitle(wordsFromPascal(themeName)),
            value: themes[themeName],
            default: themes[themeName] === themes.DarkPlus,
        })),
        onChange: shiki.setTheme,
    },
    customTheme: {
        type: OptionType.STRING,
        displayName: "自定义主题",
        description: "自定义 VS Code 主题的链接",
        placeholder: themes.MaterialCandy,
        onChange: value => {
            shiki.setTheme(value || settings.store.theme);
        },
    },
    tryDiscordHighlighter: {
        type: OptionType.SELECT,
        displayName: "尝试使用 Discord 语法高亮",
        description: "使用更轻量的 Discord 默认语法高亮和主题。",
        options: [
            {
                label: "从不",
                value: HighlighterSetting.Never,
            },
            {
                label: "优先使用 Shiki",
                value: HighlighterSetting.Secondary,
                default: true,
            },
            {
                label: "优先使用 Discord 语法高亮",
                value: HighlighterSetting.Primary,
            },
            {
                label: "始终",
                value: HighlighterSetting.Always,
            },
        ],
    },
    useDevIcon: {
        type: OptionType.SELECT,
        displayName: "语言图标",
        description: "代码块中编程语言图标的显示方式",
        options: [
            {
                label: "禁用",
                value: DeviconSetting.Disabled,
            },
            {
                label: "单色",
                value: DeviconSetting.Greyscale,
                default: true,
            },
            {
                label: "彩色",
                value: DeviconSetting.Color,
            },
        ],
        onChange: (newValue: DeviconSetting) => {
            if (newValue === DeviconSetting.Disabled) disableStyle(deviconStyle);
            else enableStyle(deviconStyle);
        },
    },
    bgOpacity: {
        type: OptionType.SLIDER,
        displayName: "背景不透明度",
        description: "设置背景不透明度",
        markers: [0, 20, 40, 60, 80, 100],
        default: 100,
        stickToMarkers: false,
        componentProps: {
            onValueRender: null, // Defaults to percentage
        },
    },
}, {
    theme: {
        disabled() { return !!this.store.customTheme; },
    },
    customTheme: {
        isValid(value) {
            if (!value) return true;
            const url = parseUrl(value);
            if (!url) return "必须是有效的链接";

            if (!url.pathname.endsWith(".json")) return "必须是 JSON 文件";

            return true;
        },
    }
});
