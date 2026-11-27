/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { IS_MAC } from "@utils/constants";
import { Margins } from "@utils/margins";
import { identity } from "@utils/misc";
import { Select } from "@webpack/common";

export function MacOSVibrancySettings() {
    const settings = useSettings(["macosVibrancyStyle"]);

    if (!IS_MAC || IS_WEB) return null;

    return (
        <ErrorBoundary noop>
            <Heading className={Margins.bottom8}>macOS 窗口材质（需要重启）</Heading>
            <Select
                className={Margins.bottom20}
                placeholder="窗口材质"
                options={[
                    // Sorted from most opaque to most transparent
                    {
                        label: "无材质效果", value: undefined
                    },
                    {
                        label: "页面下方（窗口着色）",
                        value: "under-page"
                    },
                    {
                        label: "内容",
                        value: "content"
                    },
                    {
                        label: "窗口",
                        value: "window"
                    },
                    {
                        label: "选中区域",
                        value: "selection"
                    },
                    {
                        label: "标题栏",
                        value: "titlebar"
                    },
                    {
                        label: "页眉",
                        value: "header"
                    },
                    {
                        label: "侧边栏",
                        value: "sidebar"
                    },
                    {
                        label: "工具提示",
                        value: "tooltip"
                    },
                    {
                        label: "菜单",
                        value: "menu"
                    },
                    {
                        label: "浮动面板",
                        value: "popover"
                    },
                    {
                        label: "全屏界面（透明且略微暗化）",
                        value: "fullscreen-ui"
                    },
                    {
                        label: "HUD（透明度最高）",
                        value: "hud"
                    },
                ]}
                select={v => settings.macosVibrancyStyle = v}
                isSelected={v => settings.macosVibrancyStyle === v}
                serialize={identity}
            />
        </ErrorBoundary>
    );
}
