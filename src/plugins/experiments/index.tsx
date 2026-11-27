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

import ErrorBoundary from "@components/ErrorBoundary";
import { ErrorCard } from "@components/ErrorCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Devs, IS_MAC } from "@utils/constants";
import { Margins } from "@utils/margins";
import definePlugin from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { React } from "@webpack/common";


const KbdStyles = findByPropsLazy("key", "combo");
const modKey = IS_MAC ? "cmd" : "ctrl";
const altKey = IS_MAC ? "opt" : "alt";

export default definePlugin({
    name: "Experiments",
    description: "在 Discord 中启用实验功能和其他仅限开发者使用的功能",
    tags: ["Developers", "Utility"],
    authors: [
        Devs.Megu,
        Devs.Ven,
        Devs.Nickyux,
        Devs.BanTheNons,
        Devs.Nuckyz,
    ],

    patches: [
        {
            find: "Object.defineProperties(this,{isDeveloper",
            replacement: {
                match: /(?<={isDeveloper:\{[^}]+?,get:\(\)=>)\i/,
                replace: "true"
            }
        },
        {
            find: 'type:"user",revision',
            replacement: {
                match: /!(\i)(?=&&"CONNECTION_OPEN")/,
                replace: "!($1=true)"
            }
        },
        {
            find: 'placeholder:"Search experiments"',
            replacement: [
                {
                    match: /(?<=children:\[)(?=null!=.{0,150}"Installation ID:)/,
                    replace: "$self.WarningCard(),"
                },
                // for some reason the installation id and copy buttons are on
                // different lines so it looks stupid when the card above is added
                {
                    match: /(?<=,marginBottom:16)(?=\},children:\[)/,
                    replace: ',flexDirection:"row",alignItems:"center"'
                }
            ]
        },
        // Enable experiment embed on sent experiment links
        {
            find: "Clear Treatment ",
            replacement: [
                {
                    match: /\i\?\.isStaff\(\)/,
                    replace: "true"
                },
                // Fix some tricky experiments name causing a client crash
                {
                    match: /\.isStaffPersonal\(\).+?if\(null==(\i)\|\|null==\i(?=\)return null;)/,
                    replace: "$&||({})[$1]!=null"
                }
            ]
        },
        // Fix another function which cases crashes with tricky experiment names and the experiment embed
        {
            find: "}getServerAssignment(",
            replacement: {
                match: /}getServerAssignment\((\i),\i,\i\){/,
                replace: "$&if($1==null)return;"
            }
        },
        // Enable playground embed on sent playground links
        // dev://playground/mana, dev://playground/payments, dev://playground/virtual-currency,
        // dev://playground/nitro, dev://playground/mfa, dev://playground/cms, dev://playground/void
        {
            find: '"Open Playground',
            replacement: {
                match: "isStaff()||",
                replace: "$& true||"
            }
        },
        {
            // Expands the experiment uri regex to allow negative numbers, e.g. dev://experiment/2026-02-mana-playground-access/-1
            // -1 is "Not Eligible"
            find: '"^dev://experiment/',
            replacement: {
                match: /(?<=dev:\/\/experiment.{0,20}?)\[0-9\]\+/,
                replace: "[0-9-]+"
            }
        }
    ],

    settingsAboutComponent: () => {
        return (
            <Paragraph size="md">
                提示：可通过以下快捷键打开 Discord 的开发者工具： {" "}
                <div className={KbdStyles.combo} style={{ display: "inline-flex" }}>
                    <kbd className={KbdStyles.key}>{modKey}</kbd>{" "}
                    <kbd className={KbdStyles.key}>{altKey}</kbd>{" "}
                    <kbd className={KbdStyles.key}>O</kbd>{" "}
                </div>
            </Paragraph>
        );
    },

    WarningCard: ErrorBoundary.wrap(() => (
        <ErrorCard id="vc-experiments-warning-card" className={Margins.bottom16}>
            <Flex flexDirection="column" gap={8}>
                <Heading tag="h3">请稍等</Heading>

                <Paragraph>
                    实验功能是 Discord 尚未发布的功能。它们可能无法使用，也可能导致客户端异常或账号被停用。
                </Paragraph>

                <Paragraph>
                    请仅在了解影响的情况下使用实验功能。Vencord 不对由此造成的损失负责。如果不了解某项实验功能的用途，请保留默认状态。我们可能也不清楚它的用途，请勿就此询问我们。
                </Paragraph>

                <Paragraph>
                    <b>你无法使用服务端功能，例如勾选「Send to Client」。</b>
                </Paragraph>
            </Flex>
        </ErrorCard>
    ), { noop: true })
});
