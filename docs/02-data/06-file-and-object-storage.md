---
doc_id: DB-04
read_date: null
is_read: false
mastery: null
---

# 文件与对象存储

- **教程 ID：** DB-06
- **学习优先级：** P1（进阶）
- **所属模块：** 数据库与数据存储（`02-data`）
- **前置知识：** [DB-01《关系数据建模》](01-relational-data-modeling.md)、[DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md)、[CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)
- **技术背景：** PostgreSQL、Amazon S3、S3 兼容对象存储、Python、FastAPI
- **资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在 AI 全栈应用中，除了用户、会话、消息和任务记录等结构化数据，还需要处理大量非结构化数据，例如：

- RAG 知识库中的 PDF、Word 和 Excel 文档；
- 多模态模型的输入图片、音频和视频；
- AI Agent 生成的报告、图表和其他文件；
- 工业 AI 系统中的设备手册、检测图像和历史数据文件；
- 大模型生成的数据集及中间处理结果。

这些数据通常不适合全部存入关系数据库，而是需要由文件系统或对象存储系统承担存储职责。

本篇教程重点掌握文件存储与对象存储的区别、对象存储的访问机制、文件元数据设计、上传下载流程、预签名 URL、文件安全、生命周期管理，以及对象存储与关系数据库之间的协作机制。

不深入讨论分布式存储底层算法、云服务部署及 RAG 文档解析算法。

## 2. 常见的数据存储方式

### 2.1 块存储、文件存储与对象存储

按照数据组织方式和访问接口，可以将常见存储系统分为三类。

![块存储按块地址访问、文件存储按目录路径访问、对象存储按对象键访问](assets/06-file-and-object-storage/01-storage-models.svg)

*图 1　三种存储方式的数据组织模型*

| 对比维度 | 块存储（Block Storage） | 文件存储（File Storage） | 对象存储（Object Storage） |
|---|---|---|---|
| 管理单位 | 数据块 | 文件 | 对象 |
| 数据组织 | 块地址 | 目录树 | 对象键 |
| 访问方式 | 块设备接口 | 文件系统接口 | HTTP API、SDK |
| 局部修改 | 支持块级读写 | 通常支持 | 通常以完整对象写入为主 |
| 典型技术 | SSD、云硬盘 | ext4、NFS、SMB | Amazon S3、MinIO |
| 典型用途 | 数据库底层存储 | 共享文件、应用目录 | 图片、文档、音视频、备份 |

对于 AI 全栈开发工程师，重点是理解文件存储与对象存储在应用层的区别，而不是实现底层存储系统。

### 2.2 本地文件存储

最简单的文件管理方式是将用户上传的文件保存在应用服务器的本地磁盘。

```text
uploads/
├── documents/
│   ├── manual.pdf
│   └── report.docx
└── images/
    ├── image-001.png
    └── image-002.jpg
```

Python 可以通过标准文件系统接口访问这些文件。

```python
from pathlib import Path

path = Path("uploads/documents/manual.pdf")

with path.open("rb") as f:
    data = f.read()
```

本地文件存储具有实现简单、无需额外服务、适合开发调试等优点，但存在一些工程限制：

- 多个后端实例默认无法共享各自的本地文件。
- 容器被删除或重新创建时，未持久化的文件可能丢失。
- 文件容量受到服务器磁盘限制。
- 备份、扩容和访问控制需要额外设计。

通过持久化卷或共享文件系统可以解决其中部分问题，但对于需要弹性扩容的 Web 应用，对象存储通常更加合适。

### 2.3 将文件直接存入数据库

关系数据库也可以保存二进制数据。例如 PostgreSQL 的 `BYTEA` 类型。

```sql
CREATE TABLE binary_files (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    filename TEXT NOT NULL,
    content BYTEA NOT NULL
);
```

直接存入数据库的优势是文件内容与业务记录可以纳入同一个数据库事务，简化一致性管理。

但是，当文件数量和体积不断增加时，可能增加数据库的存储、备份、复制和 I/O 压力。

对于少量小型二进制数据，可以考虑数据库存储；对于大量 PDF、图片、音视频等文件，通常采用以下分工：

**关系数据库负责管理文件，对象存储负责保存文件内容。**

## 3. 对象存储的核心概念

### 3.1 Bucket、Object 与 Key

对象存储将数据组织为独立的对象（Object），每个对象包含文件内容及相关元数据。

以 Amazon S3 的通用存储桶为例，主要包含以下概念。

| 概念 | 中文名称 | 作用 |
|---|---|---|
| Bucket | 存储桶 | 管理和容纳对象的逻辑容器 |
| Object | 对象 | 文件内容及相关元数据 |
| Key | 对象键 | 对象在存储桶中的标识 |
| Metadata | 元数据 | 文件类型、大小、自定义属性等信息 |
| Version ID | 版本 ID | 启用版本控制后，用于标识特定对象版本 |
| Endpoint | 服务端点 | 对象存储服务的网络访问地址 |

例如，一个企业 AI 知识库的对象存储结构可以表示为：

![ai-platform 存储桶中通过 tenants、documents、images 等前缀组织对象及完整对象键示例](assets/06-file-and-object-storage/02-object-key-structure.svg)

*图 2　对象存储的逻辑组织结构*

需要注意的是，传统 S3 通用存储桶采用扁平的对象组织方式，并不存在普通文件系统意义上的多级目录。

上述目录结构实际上是通过对象键中的前缀（Prefix）和 `/` 分隔符模拟出来的。（参见 [Amazon S3 对象键命名](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-keys.html)）

### 3.2 对象存储的基本操作

| 操作 | S3 API | 用途 |
|---|---|---|
| 上传对象 | `PutObject` | 保存文件 |
| 下载对象 | `GetObject` | 获取文件内容 |
| 查询元数据 | `HeadObject` | 获取对象属性，不读取文件内容 |
| 删除对象 | `DeleteObject` | 删除对象或创建删除标记 |
| 列举对象 | `ListObjectsV2` | 按前缀等条件列举对象 |
| 复制对象 | `CopyObject` | 在服务端复制对象 |

对象存储通常通过 HTTP API 或 SDK 进行访问，而不是通过 Python 的 `open()` 函数直接访问。

### 3.3 对象存储的主要特点

对象存储具有以下工程特点：

- **可扩展性：** 应用不需要自行管理底层磁盘容量。
- **独立访问：** 多个后端实例、任务执行器可以共享同一套对象存储服务。
- **数据持久化：** 对象的生命周期可以独立于应用进程和容器。
- **访问控制：** 可以通过存储策略、服务身份及预签名 URL 控制访问。
- **生命周期管理：** 支持自动归档、过期删除和版本管理。

对象存储通常不适合频繁修改文件内部的少量字节，也不适合直接替代关系数据库进行复杂查询、关联查询和业务事务处理。

### 3.4 数据一致性

不能简单地认为所有对象存储都采用最终一致性。

Amazon S3 对对象的写入、覆盖、删除及相关读取提供强一致性保证，但这并不意味着多个对象之间，或者 PostgreSQL 与 S3 之间存在统一的事务。（参见 [Amazon S3 数据一致性模型](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)）

使用其他 S3 兼容存储服务时，需要根据其实际实现确认一致性和 API 支持情况。

## 4. 文件元数据与数据库设计

### 4.1 文件内容与元数据分离

在 AI 全栈应用中，推荐将文件内容与业务元数据分开管理。

![React 前端访问 FastAPI，后端分别使用 SQL 管理文件元数据并通过 S3 API 保存原始内容](assets/06-file-and-object-storage/03-metadata-and-content.svg)

*图 3　关系数据库与对象存储的职责分工*

数据库是业务文件管理的主要入口，对象存储是实际文件内容的保存位置。

例如，当用户查看自己的上传文件列表时，后端应该查询 PostgreSQL，而不是直接列举整个存储桶中的对象。

### 4.2 文件元数据表设计

一个简化的 PostgreSQL 文件元数据表如下：

```sql
CREATE TABLE files (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    owner_id UUID NOT NULL,

    bucket TEXT NOT NULL,
    object_key TEXT NOT NULL,
    version_id TEXT,

    filename TEXT NOT NULL,
    content_type TEXT,
    size_bytes BIGINT CHECK (size_bytes >= 0),
    sha256 CHAR(64),

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'validating', 'ready',
            'failed', 'deleting', 'deleted'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,

    UNIQUE (bucket, object_key)
);

CREATE INDEX idx_files_tenant_created
ON files (tenant_id, created_at DESC);
```

实际项目中，应根据业务模型补充用户、租户等外键约束。

主要字段的作用如下：

| 字段 | 作用 |
|---|---|
| `id` | 应用内部统一的文件标识 |
| `tenant_id` | 多租户数据隔离 |
| `owner_id` | 文件所有者 |
| `bucket` | 所属存储桶 |
| `object_key` | 对象存储定位信息 |
| `version_id` | 可选的对象版本标识 |
| `filename` | 用户可见的原始文件名 |
| `content_type` | 文件媒体类型 |
| `size_bytes` | 文件字节数 |
| `sha256` | 文件内容校验及去重依据 |
| `status` | 文件生命周期状态 |

### 4.3 文件 ID、文件名与对象键

这三个概念需要明确区分。

```text
文件 ID：
550e8400-e29b-41d4-a716-446655440000

原始文件名：
设备操作手册.pdf

对象键：
tenants/tenant-001/files/
550e8400-e29b-41d4-a716-446655440000.pdf
```

对象键通常由后端生成，而不是直接使用用户上传的文件名。

这样可以避免同名文件覆盖、特殊字符处理、路径安全问题，也可以让文件的业务名称与物理存储位置解耦。

用户修改文件名称时，通常只需要更新数据库中的 `filename`，不需要复制或移动对象。

### 4.4 文件定位信息与访问地址

数据库中通常应持久化：

```text
bucket + object_key + 可选的 version_id
```

而不是持久化带有临时签名的 HTTP URL。

因为访问地址可能随服务端点、部署环境、访问权限和签名有效期变化，而对象定位信息相对稳定。

对于前端和 Agent 工具，也应优先传递业务层的 `file_id`，由后端负责解析实际存储位置。

## 5. 文件上传与下载

### 5.1 后端代理上传

后端代理上传是指文件首先发送给应用服务器，再由应用服务器将文件写入对象存储。

![浏览器将文件上传至 FastAPI，由后端验证、管理元数据并写入对象存储](assets/06-file-and-object-storage/04-proxy-upload.svg)

*图 4　后端代理上传*

这种方式通常使用 `multipart/form-data` 请求。

在 FastAPI 中，可以使用 `UploadFile` 接收文件：

```python
from fastapi import FastAPI, UploadFile

app = FastAPI()


@app.post("/files")
async def upload_file(file: UploadFile):
    return {
        "filename": file.filename,
        "content_type": file.content_type,
    }
```

该示例仅展示文件接收接口，尚未实现文件持久化与安全验证。接收表单文件需要安装 `python-multipart`。

与直接使用 `bytes` 接收文件相比，`UploadFile` 使用可从内存转移到磁盘的临时文件机制，避免必须将整个大文件同时保存在内存中。（参见 [FastAPI Request Files](https://fastapi.tiangolo.com/tutorial/request-files/)）

但是，如果直接调用不带大小参数的 `await file.read()`，仍可能将整个文件加载到内存。因此，大文件通常应采用分块读取或文件对象传输。

后端代理上传的优点是控制逻辑集中、验证方便；缺点是文件流量经过应用服务器，占用后端网络、磁盘和计算资源。

### 5.2 客户端直传对象存储

客户端直传是指后端负责认证、授权和签发临时上传凭证，而文件内容直接从客户端发送至对象存储。

![浏览器向后端申请签名 URL，直接 PUT 文件至对象存储，随后通知后端校验对象](assets/06-file-and-object-storage/05-direct-upload.svg)

*图 5　基于预签名 URL 的客户端直传流程*

典型的上传流程如下：

1. 前端向后端申请上传文件。
2. 后端检查用户权限、文件类型、声明大小和存储配额。
3. 后端生成文件 ID、对象键和预签名 URL，并创建 `pending` 状态的数据库记录。
4. 前端直接向对象存储上传文件。
5. 上传成功后，前端通知后端，或者由对象存储产生事件通知。
6. 后端检查实际对象、文件大小、完整性和安全性，验证通过后将状态更新为 `ready`。

需要特别注意，前端报告上传成功，不代表文件已经通过后端的业务验证。

### 5.3 两种上传方式的比较

| 对比维度 | 后端代理上传 | 客户端直传 |
|---|---|---|
| 文件传输路径 | 经过后端 | 直接进入对象存储 |
| 实现复杂度 | 较低 | 较高 |
| 后端带宽压力 | 较大 | 较小 |
| 上传过程控制 | 较方便 | 需要签名条件与后续校验 |
| 大文件支持 | 需要额外优化 | 更适合 |
| 典型场景 | 小文件、内部工具 | 知识库、图片及音视频应用 |

对于小型 AI 应用，可以从后端代理上传开始；当文件数量、体积或并发量增加时，再考虑客户端直传。

### 5.4 文件下载

文件下载也可以采用两种模式：

- **后端代理下载：** 后端检查权限，从对象存储读取文件，再通过流式响应发送给客户端。
- **客户端直接下载：** 后端检查权限后，生成临时下载 URL，由客户端直接访问对象存储。

直接下载可以降低后端流量压力；代理下载则更便于实施动态授权、内容转换和访问审计。

对于 PDF 预览、视频播放等场景，还可以利用 HTTP Range 请求按字节范围读取对象，而不必一次下载完整文件。

## 6. 预签名 URL（Presigned URL）

### 6.1 基本原理

预签名 URL 是对象存储访问授权的一种方式。

后端使用具有相应权限的服务凭证，为特定对象和操作生成一个具有有效期的签名 URL。

例如：

```text
https://storage.example.com/ai-platform/manual.pdf
    ?X-Amz-Algorithm=AWS4-HMAC-SHA256
    &X-Amz-Credential=...
    &X-Amz-Expires=300
    &X-Amz-Signature=...
```

以上为简化示意，实际 URL 由 SDK 生成。

预签名 URL 通常将访问权限限定在特定对象、HTTP 方法、有效期及签名约束内。

客户端不需要持有对象存储的长期访问密钥即可执行被授权的操作。

但是，**预签名 URL 本身就是一种临时访问凭证**。获得该 URL 的其他主体也可能使用它，因此不能随意公开。

Amazon S3 的预签名 URL 在有效期内通常可以重复使用，其实际有效期还受到签发凭证有效期等因素的限制。（参见 [Amazon S3 预签名 URL](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)）

### 6.2 Python 生成预签名 URL

Boto3 是 AWS 提供的 Python SDK，可以用于访问 Amazon S3，也可根据兼容性访问其他 S3 兼容存储服务。

安装依赖：

```bash
pip install boto3
```

生成上传 URL：

```python
import boto3
from botocore.config import Config

s3 = boto3.client(
    "s3",
    config=Config(signature_version="s3v4"),
)

upload_url = s3.generate_presigned_url(
    ClientMethod="put_object",
    Params={
        "Bucket": "ai-platform",
        "Key": "tenants/tenant-001/files/file-001.pdf",
        "ContentType": "application/pdf",
        "IfNoneMatch": "*",
    },
    ExpiresIn=300,
    HttpMethod="PUT",
)
```

其中：

- `put_object` 指定上传操作。
- `Bucket` 和 `Key` 指定目标对象。
- `ContentType` 约束请求中的媒体类型声明。
- `IfNoneMatch` 要求目标对象当前不存在，防止已有对象被覆盖。
- `ExpiresIn=300` 表示请求的签名有效期为 300 秒。

服务端凭证应通过 SDK 的凭证管理机制提供，而不是直接硬编码到源代码中。

这里采用 Amazon S3 支持的条件写入机制，其他兼容服务是否支持相同参数需要单独确认。（参见 [Amazon S3 条件写入](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)、[Boto3 generate_presigned_url](https://docs.aws.amazon.com/boto3/latest/reference/services/s3/client/generate_presigned_url.html)）

### 6.3 前端使用签名 URL 上传

前端取得上传 URL 后，可以直接使用 JavaScript 的 Fetch API 上传文件。

```javascript
async function uploadToStorage(file, uploadUrl) {
    const response = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
            "Content-Type": "application/pdf",
            "If-None-Match": "*",
        },
        body: file,
    });

    if (!response.ok) {
        throw new Error("Upload failed");
    }
}
```

此处直接将文件内容作为 PUT 请求体发送，而不是使用 `FormData` 包装文件。

客户端必须遵守签名时约定的请求方法和请求头，否则可能导致签名验证失败。

如果前端与对象存储不属于同一个源，还需要为存储服务配置合适的 CORS 规则，允许指定来源、方法及请求头。

CORS 解决的是浏览器跨源访问限制，并不能替代对象存储授权。（参见 [Amazon S3 CORS](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cors.html)）

### 6.4 生成下载 URL

下载文件时，可以为同一个对象签发 GET URL。

```python
download_url = s3.generate_presigned_url(
    ClientMethod="get_object",
    Params={
        "Bucket": "ai-platform",
        "Key": "tenants/tenant-001/files/file-001.pdf",
    },
    ExpiresIn=300,
    HttpMethod="GET",
)
```

在签发下载 URL 之前，必须先根据文件 ID 查询数据库，并验证当前用户是否具有访问该文件的权限。

如果启用了对象版本控制，还可以根据业务需要在参数中指定 `VersionId`，使下载操作指向确定的文件版本。

### 6.5 预签名 PUT 与预签名 POST

| 对比维度 | 预签名 PUT | 预签名 POST |
|---|---|---|
| 请求方式 | PUT | POST |
| 文件传输 | 原始文件请求体 | 表单 |
| 授权方式 | 签名 URL 及签名请求参数 | 签名表单及策略条件 |
| 大小限制 | 需结合具体签名约束或额外控制 | 支持 `content-length-range` 等策略条件 |

Amazon S3 的预签名 POST 可以通过上传策略约束文件大小、对象键及媒体类型等字段。（参见 [Boto3 generate_presigned_post](https://docs.aws.amazon.com/boto3/latest/reference/services/s3/client/generate_presigned_post.html)）

对于需要严格控制客户端上传文件大小的业务，可以考虑预签名 POST，或者采用其他能够在上传阶段执行大小限制的机制。

签名中的 `Content-Type` 只是对声明值的约束，不代表文件真实内容已经通过类型验证。

## 7. 大文件上传与完整性验证

### 7.1 分片上传（Multipart Upload）

当文件体积较大时，一次 HTTP 请求上传整个文件可能遇到网络中断、请求超时及重复传输的问题。

对象存储通常提供分片上传机制，将一个大型对象拆分为多个数据片段并独立上传。

![原始文件拆分成四个独立上传的分片，完成上传后组合为完整对象](assets/06-file-and-object-storage/06-multipart-upload.svg)

*图 6　对象存储分片上传机制*

在 Amazon S3 中，基本过程包括：

| 阶段 | API | 作用 |
|---|---|---|
| 初始化 | `CreateMultipartUpload` | 创建上传任务并获得 Upload ID |
| 上传分片 | `UploadPart` | 独立上传各数据片段 |
| 完成上传 | `CompleteMultipartUpload` | 将分片组合为完整对象 |
| 中止上传 | `AbortMultipartUpload` | 取消任务并清理相关分片 |

分片上传具有并行传输、失败分片单独重试及减少重复传输等优势。

实现断点续传时，应用还需要记录 Upload ID、已上传分片编号及相应 ETag 等信息。

未完成的分片可能持续占用存储空间并产生费用，因此必须设计清理机制。（参见 [Amazon S3 Multipart Upload](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html)）

注意，S3 的 Multipart Upload 与 HTTP 的 `multipart/form-data` 是不同层次的机制。

### 7.2 文件完整性校验

文件上传过程中，需要确认实际保存的内容与预期内容一致。

常用的校验方式包括文件大小、MD5、SHA-256 和存储服务提供的校验和（Checksum）。

Python 可以通过分块读取计算 SHA-256：

```python
import hashlib


def calculate_sha256(path: str) -> str:
    hasher = hashlib.sha256()

    with open(path, "rb") as file:
        while chunk := file.read(1024 * 1024):
            hasher.update(chunk)

    return hasher.hexdigest()
```

SHA-256 可以用于：

- 验证文件内容是否发生变化；
- 识别重复上传的文件；
- 判断 RAG 文档是否需要重新处理；
- 建立文件内容与处理结果之间的对应关系。

需要区分以下概念：

| 概念 | 含义 |
|---|---|
| SHA-256 | 根据文件内容计算的密码学哈希 |
| ETag | 对象版本或内容的验证标识，具体语义依赖存储实现 |
| Checksum | 用于验证数据完整性的校验值 |

S3 的 ETag 不一定等于完整文件的 MD5。例如，分片上传生成的对象通常不满足这种关系。（参见 [Amazon S3 对象完整性校验](https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html)）

哈希一致只能说明内容一致性，不能说明文件内容安全或上传者具有合法权限。

## 8. 数据库与对象存储的一致性

### 8.1 跨存储系统的事务问题

假设一次文件上传需要完成两个操作：

```text
操作 A：将文件写入对象存储
操作 B：将文件元数据写入 PostgreSQL
```

可能出现以下结果：

| 对象写入 | 数据库写入 | 结果 |
|---|---|---|
| 成功 | 成功 | 文件正常可用 |
| 成功 | 失败 | 产生无业务记录的孤儿对象 |
| 失败 | 成功 | 数据库记录指向不存在的文件 |
| 失败 | 失败 | 上传失败 |

PostgreSQL 的事务不能直接回滚已经成功完成的 S3 上传操作。

因此，这类问题需要在应用层通过状态管理、幂等操作、失败补偿和定期核对解决。

### 8.2 文件状态管理

一种常见设计是为文件建立显式生命周期状态。

![pending、validating、ready、deleting、deleted 状态及上传验证失败的分支](assets/06-file-and-object-storage/07-file-state-machine.svg)

*图 7　文件生命周期状态转换示意*

在客户端直传模式下，后端可以先创建 `pending` 记录，再签发上传 URL。

文件上传之后，后端通过 `HeadObject` 等操作检查对象是否存在、实际大小是否符合预期，然后执行必要的内容验证。

只有验证完成后，文件才进入 `ready` 状态。

文件的存储状态与 AI 处理状态应当分离。例如，一个 PDF 文件已经成功保存，但尚未完成 RAG 索引构建，此时：

```text
file_status: ready
ingestion_status: processing
```

文件可用并不意味着知识库已经可以检索该文件。

### 8.3 幂等性与失败补偿

文件系统需要考虑网络超时、重复提交和服务重启等情况。

| 异常场景 | 处理思路 |
|---|---|
| 上传申请重复提交 | 使用幂等键，避免重复创建文件记录 |
| 上传成功通知重复到达 | 通过条件更新实现幂等状态转换 |
| 上传长期未完成 | 将记录标记为失败并清理残留对象 |
| 对象存在但数据库记录缺失 | 定期核对并清理孤儿对象 |
| 文件删除失败 | 保持 `deleting` 状态并重试 |
| 上传后文件被覆盖 | 使用条件写入、独立对象键或固定对象版本 |

尤其需要注意最后一种情况：如果预签名 PUT URL 仍然有效，客户端可能再次上传同一个对象键，导致已经验证过的文件被替换。

对于已验证文件，可以采用只允许首次写入的条件请求、固定 `VersionId`，或者将验证完成的文件保存到客户端无权写入的正式存储区域。清理时也应考虑尚未失效的上传凭证，避免对象被重新创建。

后台任务、消息重试及可靠投递机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)。

## 9. 文件访问控制与安全

### 9.1 私有存储与最小权限原则

对于企业知识库、用户附件、工业文档等敏感文件，通常应采用私有存储桶。

后端负责：

```text
认证用户
    ↓
查询文件记录
    ↓
检查租户与资源访问权限
    ↓
确认文件状态
    ↓
签发临时访问 URL
```

对象存储服务账户也应遵循最小权限原则。例如，负责解析文档的 Worker 通常只需要读取相应文件，不需要拥有整个存储桶的删除权限。

租户 ID 作为对象键前缀有助于组织数据，但前缀命名本身不是安全隔离机制。

相关授权机制参见 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)。

### 9.2 文件上传安全

用户上传的文件属于不可信输入，不能只依赖文件扩展名或者 HTTP 请求中的 `Content-Type` 判断文件是否合法。

| 安全风险 | 防护措施 |
|---|---|
| 恶意文件上传 | 文件类型白名单、内容检测、必要的恶意软件扫描 |
| 文件类型伪造 | 检查文件特征及实际格式 |
| 路径遍历 | 由后端生成存储路径及对象键 |
| 超大文件攻击 | 请求大小限制、用户配额及上传频率限制 |
| 压缩炸弹 | 限制解压后的大小、文件数量和资源消耗 |
| 跨租户访问 | 服务端资源级授权 |
| 恶意文档解析 | 隔离解析环境、限制 CPU、内存及执行时间 |
| 签名 URL 泄露 | 短有效期，避免将完整签名 URL 写入日志 |

对于需要在线展示的用户文件，还应限制危险的内联内容，必要时使用独立域名或强制附件下载。

文件安全验证应与 AI 文档处理流程衔接：未经验证的文件不应该直接交给具有较高权限的解析器、Agent 或其他自动化工具。（参见 [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)）

### 9.3 数据加密

文件存储中的加密通常包括两个方面。

| 类型 | 作用 | 常见方式 |
|---|---|---|
| 传输加密 | 保护网络传输过程中的数据 | HTTPS/TLS |
| 静态加密 | 保护持久化存储中的数据 | 服务端加密、KMS 密钥管理 |

加密与访问授权是互补的安全措施。即使文件已经加密，也仍然需要正确配置用户权限和服务账户权限。

## 10. 文件生命周期管理

### 10.1 文件的生命周期

不同业务文件具有不同的保存时间和访问频率。

![文件创建、使用、归档、删除的生命周期及跳过归档直接删除的路径](assets/06-file-and-object-storage/08-object-lifecycle.svg)

*图 8　文件生命周期管理*

应用可以根据业务需求设置不同的保留策略。以下为示例，并非固定行业标准。

| 文件类型 | 示例保留策略 |
|---|---|
| 临时上传文件 | 1 天后清理未完成的上传 |
| Agent 中间产物 | 7 天后清理 |
| 用户生成的报告 | 根据用户设置保留 |
| RAG 原始文档 | 随知识库生命周期保留 |
| 企业历史资料 | 按业务及合规要求归档 |

### 10.2 存储类别与冷热数据

对象存储服务通常提供不同的存储类别（Storage Class）。

| 数据类别 | 特点 | 典型应用 |
|---|---|---|
| 热数据 | 高频访问，要求快速读取 | 正在使用的知识库文档 |
| 温数据 | 访问频率较低 | 历史报告 |
| 冷数据 | 很少访问，可能需要恢复过程 | 长期归档资料 |

较低的存储单价可能伴随最低保留期限、读取费用或更长的恢复时间。

因此，不能只根据每 GB 的存储价格选择存储类别，还需要考虑实际访问模式。

### 10.3 版本控制与删除

对象版本控制（Versioning）可以保留同一对象键的多个历史版本，用于恢复误删除或误覆盖的文件。

需要注意：

- 删除当前对象可能只是创建删除标记。
- 历史版本仍然可能占用存储空间。
- 永久删除需要处理相应历史版本。
- 版本控制不能完全替代独立备份。

Amazon S3 的 Lifecycle 机制可以配置存储类别转换、对象过期、历史版本清理及未完成分片上传清理等规则。（参见 [Amazon S3 Lifecycle 配置](https://docs.aws.amazon.com/AmazonS3/latest/userguide/intro-lifecycle-rules.html)）

业务系统还需要区分逻辑删除与物理删除，协调数据库记录、对象内容及其衍生数据的生命周期。

## 11. 对象存储在 AI 全栈开发中的应用

### 11.1 RAG 知识库

在 RAG 系统中，原始文件、业务元数据和检索数据通常分别保存在不同的存储系统中。

![RAG 文件上传后，原文进入对象存储、文件记录进入 PostgreSQL，Worker 读取原文并生成文本块及向量](assets/06-file-and-object-storage/09-rag-file-storage.svg)

*图 9　RAG 系统中的文件与检索数据存储*

保留原始文档的主要价值在于：

- 支持用户查看和下载原文；
- 支持重新解析及索引重建；
- 支持文档更新、版本比较和引用溯源；
- 支持更换 Embedding 模型后的重新向量化。

文档解析及索引构建参见 [RAG-02《文档解析、切分与索引构建》](../06-rag/02-document-ingestion.md)。

### 11.2 多模态应用

多模态 AI 应用需要管理图片、音频和视频等非文本数据。

典型处理过程为：

```text
上传图片
    ↓
对象存储保存原始文件
    ↓
PostgreSQL 保存文件记录
    ↓
后端读取文件或生成临时访问地址
    ↓
调用多模态模型
    ↓
保存分析结果
```

具体向模型传递二进制数据、Base64、URL 或厂商文件 ID，需要根据模型 API 的实际能力选择。

Base64 是二进制编码方式，而不是专门的文件存储方案。它会使编码后的数据体积约增加三分之一，因此通常不适合将大量文件直接编码到数据库或消息记录中。

### 11.3 Agent 文件产物管理

Agent 执行任务时，可能生成报告、代码文件、图表、电子表格及其他产物。

这些产物通常称为 Artifact（产物）。

Agent 执行结果可以返回结构化的文件引用：

```json
{
    "task_id": "task-001",
    "status": "completed",
    "artifacts": [
        {
            "file_id": "file-001",
            "filename": "设备故障分析报告.pdf",
            "content_type": "application/pdf"
        }
    ]
}
```

文件内容保存在对象存储中，Agent 运行记录保存文件 ID 及业务关联关系。

用户查看任务结果时，再由后端进行权限检查并生成访问地址。

这种方式可以避免将大型二进制数据放入 Agent 状态、模型上下文或消息队列。

### 11.4 工业 AI 应用

| 工业 AI 场景 | 对象存储内容 | 数据库管理内容 |
|---|---|---|
| 设备知识库 | 操作手册、维修文档 | 设备编号、文档信息 |
| 视觉质量检测 | 原始图像、检测图像 | 缺陷类别、检测结果 |
| 预测性维护 | 历史数据文件、分析报告 | 设备状态、预测结果 |
| 工业 Agent | 生成的报告和分析产物 | 任务记录、文件关联 |

对于需要频繁查询的设备指标、检测结果或时序数据，不应该仅以文件形式保存。应根据查询需求使用适当的数据库系统，对象存储主要负责原始文件及大型数据产物的管理。

## 12. 常用对象存储技术与工程选型

### 12.1 常用技术

| 技术 | 定位 | 典型适用场景 |
|---|---|---|
| Amazon S3 | AWS 托管对象存储 | 云端生产应用 |
| MinIO | S3 兼容对象存储 | 自建环境、私有化应用 |
| 阿里云 OSS | 云端对象存储服务 | 阿里云应用 |
| 腾讯云 COS | 云端对象存储服务 | 腾讯云应用 |
| Cloudflare R2 | S3 兼容对象存储服务 | Web 应用、文件分发 |
| 本地文件系统 | 无独立对象存储服务 | 开发调试、小型应用 |

对于 AI 全栈开发岗位，优先掌握 **S3 对象存储模型与常用 API**，比逐一学习不同厂商的 SDK 更重要。

S3 兼容也不代表所有 API、权限策略、事件通知及生命周期功能完全一致，具体功能仍需查阅相应服务的文档。

### 12.2 存储方案选择

![根据结构化查询和业务事务需求、文件共享和扩容需求选择关系数据库、本地文件存储或对象存储](assets/06-file-and-object-storage/10-storage-selection.svg)

*图 10　常见应用数据持久化方案的简化选型思路*

如果应用需要标准文件系统语义、共享挂载目录或者频繁随机修改文件内容，还应考虑 NFS 等共享文件存储方案，而不是直接使用对象存储。

对于典型 AI 全栈应用，可以采用以下组合：

| 数据类型 | 推荐存储方式 |
|---|---|
| 用户、会话、任务、文件元数据 | PostgreSQL |
| 缓存、临时状态 | Redis |
| 原始文档、图片、音视频 | S3 兼容对象存储 |
| 文本块、Embedding 向量 | PostgreSQL + pgvector |
| 临时计算及解析文件 | 本地临时目录 |

### 12.3 存储成本与性能

对象存储的总体成本不仅取决于文件容量，还可能包括：

- 存储容量费用；
- API 请求费用；
- 数据读取和恢复费用；
- 网络流出费用；
- 历史版本及未完成分片的存储费用。

工程优化通常包括减少不必要的文件复制、采用客户端直传、避免反复下载大型原始文件、及时清理临时产物，以及合理配置生命周期规则。

对于 Agent 和 RAG 应用，尤其需要避免每次模型调用都重复读取或传输没有发生变化的大型文件。

## 13. 常见工程问题与解决思路

| 问题 | 解决思路 |
|---|---|
| 多个后端实例无法共享上传文件 | 使用独立对象存储或共享文件系统 |
| 大文件上传导致内存占用过高 | 临时文件、分块读取、客户端直传 |
| 用户上传同名文件导致覆盖 | 使用独立文件 ID 和对象键 |
| 数据库保存的文件 URL 过期 | 保存对象定位信息，按需签发 URL |
| 上传成功但文件列表中不存在 | 检查元数据写入及状态转换 |
| 删除数据库记录后存储空间没有释放 | 执行对象清理并处理历史版本 |
| 浏览器直传出现 CORS 错误 | 检查存储桶允许的来源、方法及请求头 |
| 预签名 URL 返回 403 | 检查有效期、签发权限、方法及签名参数 |
| 文件已上传但 RAG 无法检索 | 检查独立的文档处理及索引状态 |
| Agent 运行状态越来越大 | 将大型文件产物外置，仅保存文件引用 |

## 14. 知识自检

**核心能力自检**

- [ ] 能够解释块存储、文件存储与对象存储的区别。
- [ ] 能够解释 Bucket、Object、Key 和 Metadata 的含义。
- [ ] 能够说明为什么文件内容与业务元数据通常分开存储。
- [ ] 能够设计基本的文件元数据表。
- [ ] 能够比较后端代理上传与客户端直传的优缺点。
- [ ] 能够解释预签名 URL 的工作原理、有效期及安全风险。
- [ ] 能够解释分片上传、断点续传及文件完整性验证。
- [ ] 能够分析 PostgreSQL 与对象存储之间的一致性问题。
- [ ] 能够设计文件权限控制、状态转换及生命周期管理机制。
- [ ] 能够解释对象存储在 RAG、多模态应用和 Agent 系统中的作用。

对于 AI 全栈开发工程师，本篇教程的核心是理解文件数据如何在前端、后端、对象存储、关系数据库和 AI 处理服务之间安全、可靠地流转，而不是掌握分布式对象存储系统的底层实现。

## 参考资料

1. [Amazon S3 User Guide — What is Amazon S3?](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)
2. [Amazon S3 — Naming Amazon S3 objects](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-keys.html)
3. [Amazon S3 — Download and upload objects with presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)
4. [Amazon S3 — Multipart Upload](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html)
5. [Amazon S3 — Checking object integrity](https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html)
6. [Amazon S3 — Conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html)
7. [Amazon S3 — Lifecycle configuration elements](https://docs.aws.amazon.com/AmazonS3/latest/userguide/intro-lifecycle-rules.html)
8. [Amazon S3 — Cross-origin resource sharing](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cors.html)
9. [Boto3 — generate_presigned_url](https://docs.aws.amazon.com/boto3/latest/reference/services/s3/client/generate_presigned_url.html)
10. [Boto3 — generate_presigned_post](https://docs.aws.amazon.com/boto3/latest/reference/services/s3/client/generate_presigned_post.html)
11. [FastAPI — Request Files](https://fastapi.tiangolo.com/tutorial/request-files/)
12. [OWASP — File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
