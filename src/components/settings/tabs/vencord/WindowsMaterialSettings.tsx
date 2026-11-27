/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { IS_WINDOWS } from "@utils/constants";
import { Select } from "@webpack/common";

export function WindowsMaterialSettings() {
    const settings = useSettings(["windowsMaterial"]);

    if (!IS_WINDOWS || IS_WEB || !VencordNative.native.supportsWindowsMaterial()) return null;

    return (
        <ErrorBoundary noop>
            <Heading className={Margins.bottom8}>背景材质</Heading>
            <Paragraph className={Margins.bottom8}>
                Windows 透明背景效果。此选项需要支持透明效果的主题。更改后重启生效。
            </Paragraph>

            <Select
                placeholder="无"
                options={[
                    {
                        label: "无",
                        value: "none",
                        default: true
                    },
                    {
                        label: "云母（融合系统主题与桌面壁纸生成背景）",
                        value: "mica"
                    },
                    {
                        label: "选项卡云母（着色更明显的云母材质）",
                        value: "tabbed"
                    },
                    {
                        label: "亚克力（模糊 Vesktop 窗口后方的内容，呈现半透明效果）",
                        value: "acrylic"
                    }
                ]}
                closeOnSelect={true}
                select={v => (settings.windowsMaterial = v)}
                isSelected={v => v === settings.windowsMaterial}
                serialize={s => s}
            />
        </ErrorBoundary>
    );
}
