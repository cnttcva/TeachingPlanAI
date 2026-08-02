/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular-dependencies',
      severity: 'error',
      comment: 'Không cho phép phụ thuộc vòng trong monorepo.',
      from: {
        path: '^(apps|packages)/',
      },
      to: {
        circular: true,
      },
    },

    {
      name: 'web-must-not-import-api-or-worker',
      severity: 'error',
      comment: 'Frontend không được import trực tiếp mã nguồn API hoặc Worker.',
      from: {
        path: '^apps/web/',
      },
      to: {
        path: '^apps/(api|worker)/',
      },
    },

    {
      name: 'api-must-not-import-web',
      severity: 'error',
      comment: 'API không được phụ thuộc trực tiếp vào mã nguồn giao diện Web.',
      from: {
        path: '^apps/api/',
      },
      to: {
        path: '^apps/web/',
      },
    },

    {
      name: 'worker-must-not-import-web',
      severity: 'error',
      comment: 'Worker không được phụ thuộc trực tiếp vào mã nguồn giao diện Web.',
      from: {
        path: '^apps/worker/',
      },
      to: {
        path: '^apps/web/',
      },
    },

    {
      name: 'domain-must-not-import-outer-layers',
      severity: 'error',
      comment: 'Domain không được phụ thuộc Application, Infrastructure hoặc Presentation.',
      from: {
        path: '/domain/',
      },
      to: {
        path: '/(application|infrastructure|presentation)/',
      },
    },

    {
      name: 'application-must-not-import-infrastructure',
      severity: 'error',
      comment: 'Application chỉ phụ thuộc Domain và các port; không phụ thuộc Infrastructure.',
      from: {
        path: '/application/',
      },
      to: {
        path: '/infrastructure/',
      },
    },

    {
      name: 'application-must-not-import-presentation',
      severity: 'error',
      comment: 'Application không được phụ thuộc Presentation.',
      from: {
        path: '/application/',
      },
      to: {
        path: '/presentation/',
      },
    },
  ],

  options: {
    exclude: {
      path: '(^|/)(node_modules|dist|build|\\.next|out|coverage)(/|$)',
    },

    doNotFollow: {
      path: 'node_modules',
    },

    tsConfig: {
      fileName: 'tsconfig.dependency-cruiser.json',
    },

    enhancedResolveOptions: {
      conditionNames: ['import', 'require', 'node', 'default'],
      exportsFields: ['exports'],
    },
  },
};
