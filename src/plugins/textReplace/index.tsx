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

import "./styles.css";

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ExpandableSection } from "@components/ExpandableCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { Span } from "@components/Span";
import { TooltipContainer } from "@components/TooltipContainer";
import { Devs } from "@utils/constants";
import { classNameFactory } from "@utils/css";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import { React, TextInput, useState } from "@webpack/common";

const cl = classNameFactory("vc-textReplace-");

interface Rule {
    name?: string;
    find: string;
    replace: string;
    onlyIfIncludes: string;
    id: string;
}

interface TextReplaceProps {
    title: string;
    description: string;
    rulesArray: Rule[];
    isRegex?: boolean;
}

interface RuleWithIndex {
    rule: Rule;
    index: number;
}

const makeEmptyRule: () => Rule = () => ({
    name: "",
    find: "",
    replace: "",
    onlyIfIncludes: "",
    id: crypto.randomUUID()
});

const makeEmptyRuleArray = () => [makeEmptyRule()];

const settings = definePluginSettings({
    replace: {
        type: OptionType.COMPONENT,
        component: () => {
            const { stringRules, regexRules } = settings.use(["stringRules", "regexRules"]);

            return (
                <>
                    <TextReplaceTesting />
                    <TextReplace
                        title="普通替换"
                        description="使用简单的查找替换规则，例如查找「brb」并替换为「be right back」"
                        rulesArray={stringRules}
                    />
                    <TextReplace
                        title="正则替换"
                        description="使用更灵活的正则表达式替换。这一部分供高级用户使用，不熟悉正则表达式时可跳过"
                        rulesArray={regexRules}
                        isRegex
                    />
                </>
            );
        }
    },
    stringRules: {
        type: OptionType.CUSTOM,
        default: makeEmptyRuleArray(),
        description: "使用字符串匹配替换文字的规则。"
    },
    regexRules: {
        type: OptionType.CUSTOM,
        default: makeEmptyRuleArray(),
        description: "使用正则表达式匹配替换文字的规则。"
    }
});

function stringToRegex(str: string) {
    const match = str.match(/^(\/)?(.+?)(?:\/([gimsuyv]*))?$/); // Regex to match regex
    return match
        ? new RegExp(
            match[2], // Pattern
            match[3]
                ?.split("") // Remove duplicate flags
                .filter((char, pos, flagArr) => flagArr.indexOf(char) === pos)
                .join("")
            ?? "g"
        )
        : new RegExp(str); // Not a regex, return string
}

function renderFindError(find: string) {
    try {
        stringToRegex(find);
        return null;
    } catch (e) {
        return (
            <span style={{ color: "var(--text-feedback-critical)" }}>
                {String(e)}
            </span>
        );
    }
}

function Input({ initialValue, onChange, placeholder }: {
    placeholder: string;
    initialValue: string;
    onChange(value: string): void;
}) {
    const [value, setValue] = useState(initialValue);
    return (
        <TextInput
            placeholder={placeholder}
            value={value}
            onChange={setValue}
            spellCheck={false}
            onBlur={() => value !== initialValue && setTimeout(() => onChange(value), 0)}
        />
    );
}

function TextRow({ label, description, value, onChange }: { label: string; description: string; value: string; onChange(value: string): void; }) {
    return (
        <>
            <TooltipContainer text={description}>
                <Span weight="medium" size="md">{label}</Span>
            </TooltipContainer>
            <Input
                placeholder={description}
                initialValue={value}
                onChange={onChange}
            />
        </>
    );
}

const isEmptyRule = (rule: Rule) => !rule.find;

function matchesRuleSearch(rule: Rule, query: string) {
    if (!query) return true;

    const normalizedQuery = query.trim().toLowerCase();
    return [rule.name ?? "", rule.find, rule.replace, rule.onlyIfIncludes]
        .some(value => value.toLowerCase().includes(normalizedQuery));
}

function normalizeRule(rule: Rule) {
    rule.name ??= "";
    rule.id ??= crypto.randomUUID();
}

type DropIndicator = { index: number; position: "before" | "after"; };

function TextReplace({ title, description, rulesArray, isRegex = false }: TextReplaceProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);

    function onClickRemove(index: number) {
        rulesArray.splice(index, 1);
    }

    function onChange(e: string, index: number, key: string) {
        rulesArray[index][key] = e;

        // If a rule is empty after editing and is not the last rule, remove it
        if (rulesArray[index].name === "" && rulesArray[index].find === "" && rulesArray[index].replace === "" && rulesArray[index].onlyIfIncludes === "" && index !== rulesArray.length - 1) {
            rulesArray.splice(index, 1);
        }
    }

    const filteredRules = rulesArray.reduce((acc: RuleWithIndex[], rule, index) => {
        if (matchesRuleSearch(rule, searchQuery)) {
            acc.push({ rule, index });
        }

        return acc;
    }, []);

    const handleDragOver = (index: number) => (e: React.DragEvent) => {
        e.preventDefault();
        if (draggedIndex === null || searchQuery) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const position = e.clientY - rect.top < rect.height / 2 ? "before" : "after";
        setDropIndicator(prev =>
            prev?.index === index && prev.position === position ? prev : { index, position }
        );
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (draggedIndex === null || !dropIndicator || searchQuery) {
            setDraggedIndex(null);
            setDropIndicator(null);
            return;
        }

        let targetIndex = dropIndicator.index + (dropIndicator.position === "after" ? 1 : 0);
        if (targetIndex > draggedIndex) targetIndex -= 1;

        if (targetIndex !== draggedIndex) {
            const draggedRule = rulesArray.splice(draggedIndex, 1)[0];
            rulesArray.splice(targetIndex, 0, draggedRule);
        }

        setDraggedIndex(null);
        setDropIndicator(null);
    };

    return (
        <>
            <div>
                <Heading className={Margins.bottom8}>{title}</Heading>
                <Paragraph>{description}</Paragraph>
                <div className={cl("search-input")}>
                    <TextInput
                        placeholder="搜索规则…"
                        value={searchQuery}
                        onChange={setSearchQuery}
                    />
                </div>
            </div>
            <Flex flexDirection="column" style={{ gap: "0.5em", paddingBottom: "1.25em" }}>
                {!filteredRules.length && searchQuery && (
                    <Paragraph>没有符合搜索条件的规则。</Paragraph>
                )}
                {filteredRules.map(({ rule, index }) =>
                    <div
                        key={rule.id}
                        onDragOver={handleDragOver(index)}
                        onDrop={handleDrop}
                        style={{ opacity: draggedIndex === index ? 0.5 : 1, position: "relative" }}
                    >
                        {dropIndicator?.index === index && dropIndicator.position === "before" && (
                            <div className={cl("drop-indicator")} style={{ top: 0 }} />
                        )}
                        {dropIndicator?.index === index && dropIndicator.position === "after" && (
                            <div className={cl("drop-indicator")} style={{ bottom: 0 }} />
                        )}
                        <ExpandableSection
                            renderContent={() => (
                                <>
                                    <div className={cl("input-grid")}>
                                        <TextRow
                                            label="名称"
                                            description="可选，用于识别此规则。"
                                            value={rule.name ?? ""}
                                            onChange={e => onChange(e, index, "name")}
                                        />
                                        <TextRow
                                            label="查找"
                                            description={isRegex ? "要匹配的正则表达式" : "要查找的文字"}
                                            value={rule.find}
                                            onChange={e => onChange(e, index, "find")}
                                        />
                                        <TextRow
                                            label="替换为"
                                            description="用来替换所找到内容的文字"
                                            value={rule.replace}
                                            onChange={e => onChange(e, index, "replace")}
                                        />
                                        <TextRow
                                            label="仅当包含"
                                            description="可选。仅在消息含有这段文字时应用此规则。"
                                            value={rule.onlyIfIncludes}
                                            onChange={e => onChange(e, index, "onlyIfIncludes")}
                                        />
                                    </div>
                                    {isRegex && renderFindError(rule.find)}
                                    <Button
                                        className={cl("delete-button")}
                                        variant="dangerPrimary"
                                        onClick={() => onClickRemove(index)}
                                    >
                                        删除规则
                                    </Button>
                                </>
                            )}
                        >
                            <div
                                draggable={!searchQuery}
                                onDragStart={e => {
                                    setDraggedIndex(index);
                                    e.dataTransfer.setData("text/plain", index.toString());
                                }}
                                onDragEnd={() => {
                                    setDraggedIndex(null);
                                    setDropIndicator(null);
                                }}
                                style={{ cursor: searchQuery ? "default" : "grab", flex: 1 }}
                            >
                                <Paragraph weight="medium" size="md">
                                    {rule.name
                                        ? rule.name
                                        : isEmptyRule(rule)
                                            ? `空白规则 ${index + 1}`
                                            : `规则 ${index + 1} - ${rule.find}`
                                    }
                                </Paragraph>
                            </div>
                        </ExpandableSection>
                    </div>
                )}
                <Button
                    onClick={() => {
                        setSearchQuery("");
                        rulesArray.push(makeEmptyRule());
                    }}
                    disabled={rulesArray.length > 0 && isEmptyRule(rulesArray[rulesArray.length - 1])}
                >
                    添加规则
                </Button>
            </Flex>
        </>
    );
}

function TextReplaceTesting() {
    const [value, setValue] = useState("");

    return (
        <div>
            <Heading className={Margins.bottom8}>规则测试</Heading>
            <Flex flexDirection="column" gap={6}>
                <TextInput placeholder="输入要测试的消息" onChange={setValue} />
                <TextInput placeholder="应用规则后的消息" editable={false} value={applyRules(value)} style={{ opacity: 0.7 }} />
            </Flex>
        </div>
    );
}

function applyRules(content: string): string {
    if (content.length === 0) {
        return content;
    }

    for (const rule of settings.store.stringRules) {
        if (!rule.find) continue;
        if (rule.onlyIfIncludes && !content.includes(rule.onlyIfIncludes)) continue;

        content = ` ${content} `.replaceAll(rule.find, rule.replace.replaceAll("\\n", "\n")).replace(/^\s|\s$/g, "");
    }

    for (const rule of settings.store.regexRules) {
        if (!rule.find) continue;
        if (rule.onlyIfIncludes && !content.includes(rule.onlyIfIncludes)) continue;

        try {
            const regex = stringToRegex(rule.find);
            content = content.replace(regex, rule.replace.replaceAll("\\n", "\n"));
        } catch (e) {
            new Logger("TextReplace").error(`Invalid regex: ${rule.find}`);
        }
    }

    content = content.trim();
    return content;
}

const TEXT_REPLACE_RULES_CHANNEL_ID = "1102784112584040479";
export default definePlugin({
    name: "TextReplace",
    description: "替换消息中的文字。可在 Vencord 服务器的 #textreplace-rules 频道找到现成的规则",
    tags: ["Chat", "Customisation", "Utility"],
    authors: [Devs.AutumnVN, Devs.TheKodeToad],

    settings,

    start() {
        const { stringRules, regexRules } = settings.store;

        stringRules.forEach(normalizeRule);
        regexRules.forEach(normalizeRule);
    },

    onBeforeMessageSend(channelId, msg) {
        // Channel used for sharing rules, applying rules here would be messy
        if (channelId === TEXT_REPLACE_RULES_CHANNEL_ID) return;
        msg.content = applyRules(msg.content);
    }
});
