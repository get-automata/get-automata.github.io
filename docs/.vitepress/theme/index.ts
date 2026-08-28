import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';

import './custom.css';

import ConnectionFields from './components/ConnectionFields.vue';
import IntegrationIndex from './components/IntegrationIndex.vue';
import NodeDetail from './components/NodeDetail.vue';
import NodeIndex from './components/NodeIndex.vue';
import PortTable from './components/PortTable.vue';
import SchemaTable from './components/SchemaTable.vue';
import SiteStats from './components/SiteStats.vue';

/**
 * The reference components are registered globally so a
 * page can drop `<NodeDetail type="smtp.sendMail" />`
 * under its own heading.
 *
 * **The heading stays in markdown on purpose.** VitePress
 * builds the right-hand outline from the markdown source,
 * not from rendered HTML, so a component that emitted its
 * own `<h3>` would render a page whose outline was empty —
 * and an integration page is a list of nodes, which is
 * exactly what someone uses the outline to jump between.
 */
export default {
    extends: DefaultTheme,

    enhanceApp({ app }) {
        app.component('ConnectionFields', ConnectionFields);
        app.component('IntegrationIndex', IntegrationIndex);
        app.component('NodeDetail', NodeDetail);
        app.component('NodeIndex', NodeIndex);
        app.component('PortTable', PortTable);
        app.component('SchemaTable', SchemaTable);
        app.component('SiteStats', SiteStats);
    },
} satisfies Theme;
