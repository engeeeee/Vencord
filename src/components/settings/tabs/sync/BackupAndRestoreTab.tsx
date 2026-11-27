/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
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

import { downloadSettingsBackup, uploadSettingsBackup } from "@api/SettingsSync/offline";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { Text } from "@components/Text";
import { Margins } from "@utils/margins";

function BackupAndRestoreTab() {
    return (
        <SettingsTab>
            <Flex flexDirection="column" gap="0.5em">
                <Card variant="warning">
                    <Heading tag="h4">警告</Heading>
                    <Paragraph>导入设置文件会覆盖当前设置。</Paragraph>
                </Card>

                <Paragraph size="md" className={Margins.bottom8}>
                    你可以将 Vencord 设置导出为 JSON 文件，也可以从文件导入设置，方便在不同设备间迁移，或在重装 Vencord 或 Discord 后恢复设置。
                </Paragraph>

                <Heading tag="h4">导出的设置包括：</Heading>
                <Text size="md" className={Margins.bottom8}>
                    <ul>
                        <li>&mdash; 自定义 QuickCSS</li>
                        <li>&mdash; 主题链接</li>
                        <li>&mdash; 插件设置</li>
                    </ul>
                </Text>

                <Flex>
                    <Button onClick={() => uploadSettingsBackup()}>
                        导入设置
                    </Button>
                    <Button onClick={downloadSettingsBackup}>
                        导出设置
                    </Button>
                </Flex>
            </Flex>
        </SettingsTab >
    );
}

export default wrapTab(BackupAndRestoreTab, "备份与恢复");
