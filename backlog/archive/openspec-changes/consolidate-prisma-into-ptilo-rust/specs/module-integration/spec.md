# Spec Delta

## MODIFIED Requirements

### Requirement: 模块能力注册与按需分发
系统 SHALL 通过统一注册表登记模块能力，并在有消费者请求某能力时按需懒初始化具备该能力的模块；顶层工作区 SHALL 仅为 Rossi 与 Ptilo，其他模块以嵌入式能力或站点适配器形式接入。

#### Scenario: 分发一个已注册能力
- **WHEN** 请求一个已声明的能力（如 mangaReader / illustDiscovery / novelReader）
- **THEN** 注册表 SHALL 找到第一个具备该能力的模块、幂等地初始化它，并隔离初始化异常使其不影响其他模块

#### Scenario: 装配顶层工作区
- **WHEN** 统一外壳启动并装配模块
- **THEN** 顶层工作区 SHALL 只包含 Rossi 与 Ptilo；Novel/Fushi SHALL 作为嵌入式能力；Ptilo 外部站点 SHALL 通过 Ptilo 后端和共享来源契约注册，不 SHALL 依赖 Prisma 模块注册器，也不占顶级导航位

#### Scenario: Pawchive 账号与创作者同步
- **WHEN** 用户在 Ptilo 账号界面登录、校验会话或同步创作者收藏
- **THEN** Ptilo SHALL 保留账号与创作者界面行为，并通过 Ptilo 后端契约完成账号验证及远端收藏同步

#### Scenario: 模块初始化失败
- **WHEN** 某模块初始化抛出异常
- **THEN** 注册表 SHALL 将该模块标记为 failed 并隔离异常，其他模块 SHALL 继续可用
