/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import { Card } from "@components/Card";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { TextArea, useState } from "@webpack/common";

export function OnlineThemesTab() {
    const settings = useSettings(["themeLinks"]);

    const [themeText, setThemeText] = useState(settings.themeLinks.join("\n"));

    // When the user leaves the online theme textbox, update the settings
    function onBlur() {
        settings.themeLinks = [...new Set(
            themeText
                .trim()
                .split(/\n+/)
                .map(s => s.trim())
                .filter(Boolean)
        )];
    }

    return (
        <Flex flexDirection="column" gap="1em">
            <Card variant="warning" defaultPadding>
                <Paragraph>
                    此页面面向高级用户。如果使用遇到困难，可以改用「本地主题」页面。
                </Paragraph>
            </Card>
            <Card>
                <Heading className={Margins.bottom8}>在此粘贴 CSS 文件链接</Heading>
                <Paragraph>每行一个链接</Paragraph>
                <Paragraph>可以在行首添加 @light 或 @dark，以便根据 Discord 的主题模式加载对应的样式</Paragraph>
                <Paragraph>请务必使用文件直链（raw 或 github.io）。</Paragraph>
            </Card>

            <section>
                <Heading className={Margins.bottom8}>在线主题</Heading>
                <TextArea
                    value={themeText}
                    onChange={setThemeText}
                    className={"vc-settings-theme-links"}
                    placeholder="输入主题链接…"
                    spellCheck={false}
                    onBlur={onBlur}
                    rows={10}
                />
            </section>
        </Flex>
    );
}
