import { defineConfig } from 'vitepress';

const repo = 'https://github.com/get-automata';

/**
 * `base` is `/` because this is the organisation's user
 * site — `get-automata.github.io` serves from the root.
 * A project-page deploy (`/automata/`) would need it set,
 * and every absolute link in the components would need to
 * go through `withBase()`.
 */
export default defineConfig({
    title: 'Automata',
    description:
        'Build a workflow by drawing it. Documentation for the Automata workflow engine and its editor.',

    lang: 'en-GB',
    cleanUrls: true,
    lastUpdated: true,

    /*
     * A dead link is a build failure on purpose. The
     * alternative is a docs site that quietly rots, and
     * the reference pages are generated from a snapshot
     * that can move under the prose.
     */
    ignoreDeadLinks: false,

    head: [
        ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
        ['meta', { name: 'theme-color', content: '#7a31b9' }],
    ],

    themeConfig: {
        logo: '/logo.svg',

        nav: [
            { text: 'Guide', link: '/guide/', activeMatch: '/guide/' },
            {
                text: 'Integrations',
                link: '/integrations/',
                activeMatch: '/integrations/',
            },
            { text: 'Extend', link: '/extend/', activeMatch: '/extend/' },
            { text: 'Reference', link: '/reference/http-api', activeMatch: '/reference/' },
            {
                text: 'Source',
                items: [
                    { text: 'automata-server', link: `${repo}/automata-server` },
                    { text: 'automata-web', link: `${repo}/automata-web` },
                ],
            },
        ],

        sidebar: {
            '/guide/': [
                {
                    text: 'Getting started',
                    items: [
                        { text: 'What Automata is', link: '/guide/' },
                        { text: 'Running it', link: '/guide/running-it' },
                        { text: 'Your first workflow', link: '/guide/first-workflow' },
                    ],
                },
                {
                    text: 'The model',
                    items: [
                        { text: 'Workflows and versions', link: '/guide/workflows' },
                        { text: 'Nodes, ports and edges', link: '/guide/nodes-and-ports' },
                        { text: 'Ports or config', link: '/guide/ports-or-config' },
                        { text: 'Expressions', link: '/guide/expressions' },
                        { text: 'Triggers', link: '/guide/triggers' },
                        { text: 'Connections', link: '/guide/connections' },
                    ],
                },
                {
                    text: 'Running workflows',
                    items: [
                        { text: 'Validation', link: '/guide/validation' },
                        { text: 'Executions', link: '/guide/executions' },
                        { text: 'Testing', link: '/guide/testing' },
                    ],
                },
            ],

            '/integrations/': [
                {
                    text: 'Integrations',
                    items: [
                        { text: 'All of them', link: '/integrations/' },
                        { text: 'Logic', link: '/integrations/logic' },
                        { text: 'Time', link: '/integrations/time' },
                        { text: 'HTTP', link: '/integrations/http' },
                        { text: 'OpenAI', link: '/integrations/openai' },
                        { text: 'Mastra', link: '/integrations/mastra' },
                        { text: 'IMAP', link: '/integrations/imap' },
                        { text: 'SMTP', link: '/integrations/smtp' },
                        { text: 'Slack', link: '/integrations/slack' },
                        { text: 'GitHub', link: '/integrations/github' },
                        { text: 'Notion', link: '/integrations/notion' },
                        { text: 'Postgres', link: '/integrations/postgres' },
                        { text: 'AMQP', link: '/integrations/amqp' },
                        { text: 'Debug', link: '/integrations/debug' },
                    ],
                },
            ],

            '/extend/': [
                {
                    text: 'Extending Automata',
                    items: [
                        { text: 'What a node is', link: '/extend/' },
                        { text: 'A new integration', link: '/extend/integration' },
                        { text: 'A new node', link: '/extend/node' },
                        { text: 'A new trigger', link: '/extend/trigger' },
                        { text: 'Connections and clients', link: '/extend/connections' },
                        { text: 'Testing what you wrote', link: '/extend/testing' },
                    ],
                },
            ],

            '/reference/': [
                {
                    text: 'Reference',
                    items: [
                        { text: 'HTTP API', link: '/reference/http-api' },
                        { text: 'Configuration', link: '/reference/configuration' },
                        { text: 'Validation issues', link: '/reference/validation-issues' },
                        { text: 'Every node', link: '/reference/nodes' },
                    ],
                },
            ],
        },

        socialLinks: [
            { icon: 'github', link: repo },
        ],

        search: {
            provider: 'local',
        },

        editLink: {
            pattern: `${repo}/get-automata.github.io/edit/main/docs/:path`,
            text: 'Edit this page on GitHub',
        },

        outline: [2, 3],

        footer: {
            message: 'Automata — all rights reserved.',
            copyright: 'Documentation built with VitePress.',
        },
    },
});
