import { AppDataSource } from "@database/data-source";
import { User } from "@database/entity/User";
import { compareHashedString, generateUserJWT, hashString, encrypt } from "@utils/auth";
import { IResponseWrapper } from "@utils/responses";
import {
  getUserByEmail,
  getUserByPhone,
  signInUser,
} from "@utils/user";
import { embedText, chunkText, ingestUrlToKnowledgeBase } from "@utils/vector"
import { Request } from "express";
import Joi , { LanguageMessages }from "joi";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import { GoogleGenAI, Type } from "@google/genai";
import { LlmKnowledgeBase } from "@database/entity/LlmKnowledgeBase";
import pgvector from 'pgvector';
import { usePagination } from "@database/utils";
import pdfParse from "pdf-parse";
import { UserAgent } from "@database/entity/UserAgent";
import { Agent } from "@database/entity/Agent";


export default class GeneralAgentService {
  readonly userRepository;
  readonly knowledgeBaseRepository;
  readonly userAgentRepository;
  readonly agentRepository;

  constructor(private req: Request, private res: IResponseWrapper) {
    this.userRepository = AppDataSource.getRepository(User);
    this.knowledgeBaseRepository = AppDataSource.getRepository(LlmKnowledgeBase);
    this.userAgentRepository = AppDataSource.getRepository(UserAgent);
    this.agentRepository = AppDataSource.getRepository(Agent);
  }

  async addRagData() {
    try {
      const { body, user, file } = this.req;
  
      const schema = Joi.object({
        text: Joi.string().allow("", null),
        type: Joi.string().valid("email", "pdf_text", "manual_input"),
        source: Joi.string().allow(null, "").default("manual_upload")
      }).options({ allowUnknown: true });
      const data = await schema.validateAsync(body);
  
      let fullText = "";
  
      if (data.type === "manual_input") {
        if (!data.text || data.text.trim() === "") {
          throw new Error("Text is required for manual input");
        }
        fullText = data.text;
      } else {
        if (!file || !file.buffer) {
          throw new Error("No file uploaded");
        }
  
        const mimetype = file.mimetype;
  
        if (mimetype === "application/pdf") {
          const pdf = await pdfParse(file.buffer);
          fullText = pdf.text;
        } else if (mimetype === "text/plain") {
          fullText = file.buffer.toString("utf-8");
        } else {
          throw new Error("Unsupported file type");
        }
      }
  
      const chunks = (data.type === "manual_input")
        ? [fullText]
        : await chunkText(fullText, 2000, 400); // or 500 tokens approx

      const savedChunks: LlmKnowledgeBase[] = [];
  
      for (let i = 0; i < chunks.length; i++) {
        const embedding = await embedText(chunks[i])
        const ragMemory = new LlmKnowledgeBase();

        ragMemory.user_id = user.id;
        ragMemory.text = chunks[i];
        ragMemory.embedding = pgvector.toSql(embedding);
        ragMemory.type = data.type || "pdf_text";
        ragMemory.source = data.source;
        const saved = await this.knowledgeBaseRepository.save(ragMemory);
        savedChunks.push(saved);
      }
  
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.CREATED,
        message: "RAG data added successfully",
      });
  
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        code: StatusCodes.INTERNAL_SERVER_ERROR,
        message: error.message || "An error occurred"
      });
    }
  }

  async addRagDataByUrl() {
    try {
      const { body, user } = this.req;

      const schema = Joi.object({
        url: Joi.string().uri().required(),
        // keep enums aligned with current DB enums
        type: Joi.string().valid("email", "pdf_text", "manual_input").default("manual_input"),
        source: Joi.string().valid("inbox", "manual_upload", "system").default("system"),
        chunkSize: Joi.number().min(200).max(8000).default(2000),
        overlap: Joi.number().min(0).max(4000).default(400)
      }).options({ allowUnknown: true });

      const data = await schema.validateAsync(body);

      const result = await ingestUrlToKnowledgeBase({
        userId: user.id,
        url: data.url,
        type: data.type,
        source: data.source,
        chunkSize: data.chunkSize,
        overlap: data.overlap
      });

      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.CREATED,
        message: "URL RAG data added successfully",
        data: result
      });

    } catch (error: any) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        code: StatusCodes.BAD_REQUEST,
        message: error.message || "Failed to add RAG data by URL",
      });
    }
  }

  async addAgentConfig() {
    try {
      const { body, user } = this.req;
  
      const schema = Joi.object({
        agent_id: Joi.number().required(),
        config: Joi.object().required()
      }).options({ allowUnknown: true });
  
      const data = await schema.validateAsync(body);
  
      const userAgentRepo = AppDataSource.getRepository(UserAgent);
  
      let existing = await userAgentRepo.findOne({
        where: {
          user_id: user.id,
          agent_id: data.agent_id
        }
      });
  
      if (existing) {
    
        return this.res.SuccessResponse({
          title: "Success",
          code: StatusCodes.OK,
          message: "Agent config Exists",
          data: existing
        });
      }
  
      const newUserAgent = new UserAgent();
      newUserAgent.user_id = user.id;
      newUserAgent.agent_id = data.agent_id;
      newUserAgent.config = data.config;
      newUserAgent.is_active = data.is_active;
  
      const saved = await userAgentRepo.save(newUserAgent);
  
      return this.res.SuccessResponse({
        title: "Success",
        code: StatusCodes.CREATED,
        message: "Agent config added successfully",
        data: saved
      });
  
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        code: StatusCodes.INTERNAL_SERVER_ERROR,
        message: error.message || error
      });
    }
  }

  async getAllAgents() {
    try {
      const agents = await this.agentRepository.createQueryBuilder("agent")
        .where("agent.deleted_at IS NULL")
        .orderBy("agent.id", "ASC")
        .getMany();
      return this.res.SuccessResponse({
        title: "Success",
        message: "Fetched all agents successfully",
        data: agents
      });
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        message: error.message || error
      });
    }
  }

  async getUserAgentByAgentId() {
    try {
      const { user, params } = this.req;
      const { agent_id } = params;
  
      const userAgent = await this.userAgentRepository.createQueryBuilder("user_agent")
        .where("user_agent.user_id = :user_id", { user_id: user.id })
        .andWhere("user_agent.agent_id = :agent_id", { agent_id })
        .andWhere("user_agent.deleted_at IS NULL")
        .getOne();

      if (!userAgent) {
        return this.res.ErrorResponse({
          title: "Not found",
          message: "User agent config not found"
        });
      }
      
      return this.res.SuccessResponse({
        title: "Success",
        message: "Fetched user agent config successfully",
        data: userAgent
      });
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        message: error.message || error
      });
    }
  }

  async editUserAgentConfig() {
    try {
      const { user, body } = this.req;
  
      // Validate only agent_id, is_active, and config as raw JSON
      const schema = Joi.object({
        agent_id: Joi.number().required(),
        config: Joi.object().required()
      }).options({ allowUnknown: true });
  
      const data = await schema.validateAsync(body);
  
      // Fetch the user-agent config
      const userAgent = await this.userAgentRepository
        .createQueryBuilder("user_agent")
        .where("user_agent.user_id = :userId", { userId: user.id })
        .andWhere("user_agent.agent_id = :agentId", { agentId: data.agent_id })
        .andWhere("user_agent.deleted_at IS NULL")
        .getOne();
  
      if (!userAgent) {
        return this.res.ErrorResponse({
          title: "Not found",
          message: "User agent config not found"
        });
      }
  
      // Overwrite with new config JSON
      userAgent.config = data.config;
  
      await this.userAgentRepository.save(userAgent);
  
      return this.res.SuccessResponse({
        title: "Success",
        message: "User agent config updated successfully",
        data: userAgent
      });
  
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        message: error.message || error
      });
    }
  }
  
  async getUserKnowledgeBase() {
    try {
      const { user } = this.req;
      const records = await this.knowledgeBaseRepository.createQueryBuilder("kb")
        .select(["kb.id", "kb.user_id", "kb.text", "kb.type", "kb.source", "kb.created_at", "kb.updated_at"])
        .where("kb.user_id = :userId", { userId: user.id })
        .andWhere("kb.deleted_at IS NULL")
        .orderBy("kb.id", "DESC")
        .getMany();
      return this.res.SuccessResponse({
        title: "Success",
        message: "Fetched user knowledge base successfully",
        data: records
      });
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        message: error.message || error
      });
    }
  }

  async deleteKnowledgeBaseRow() {
    try {
      const { user, params } = this.req;
      const id = params;

      const record = await this.knowledgeBaseRepository.createQueryBuilder("kb")
        .where("kb.id = :id", { id })
        .andWhere("kb.user_id = :userId", { userId: user.id })
        .andWhere("kb.deleted_at IS NULL")
        .getOne();
      
      if (!record) {
        return this.res.ErrorResponse({
          title: "Not found",
          message: "Knowledge base row not found"
        });
      }
      await this.knowledgeBaseRepository.delete(id);
      return this.res.SuccessResponse({
        title: "Success",
        message: "Knowledge base row deleted successfully"
      });
    } catch (error) {
      console.log("error :>>", error);
      return this.res.ErrorResponse({
        title: "Error",
        message: error.message || error
      });
    }
  }
  
}

