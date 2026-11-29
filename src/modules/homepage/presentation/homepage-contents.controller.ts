import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiNotFoundResponse,
	ApiOkResponse,
	ApiOperation,
	ApiSecurity,
	ApiTags,
	ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ADMIN_KEY_SCHEME } from '../../../shared/http/admin-key.guard.ts';
import { ErrorResponse } from '../../../shared/http/error-response.ts';
import { Public } from '../../../shared/http/public.ts';
import { HomepageContentService } from '../application/services/homepage-content.service.ts';
import { StrictBody } from './decorators/strict-body.decorator.ts';
import { HomepageContent } from './dto/homepage-content.dto.ts';
import {
	toHomepageBlocks,
	toHomepageBlocksPatch,
	toHomepageContentCard,
} from './mappers/homepage-content.mapper.ts';

@ApiTags('homepage')
@Controller('homepage-contents')
export class HomepageContentsController {
	constructor(private readonly _contents: HomepageContentService) {}

	@Public()
	@Get(':locale')
	@ApiOperation({ summary: 'Read the homepage content in one language' })
	@ApiOkResponse({ type: HomepageContent.Card })
	@ApiBadRequestResponse({ type: ErrorResponse })
	@ApiNotFoundResponse({ type: ErrorResponse })
	async read(
		@Param() { locale }: HomepageContent.LocaleParams,
	): Promise<HomepageContent.Card> {
		return toHomepageContentCard(await this._contents.read(locale));
	}

	@Post()
	@ApiSecurity(ADMIN_KEY_SCHEME)
	@ApiOperation({ summary: 'Save the homepage content of a new language' })
	@ApiCreatedResponse({ type: HomepageContent.Card })
	@ApiBadRequestResponse({ type: ErrorResponse })
	@ApiUnauthorizedResponse({ type: ErrorResponse })
	@ApiConflictResponse({ type: ErrorResponse })
	async create(
		@Body() request: HomepageContent.CreateRequest,
	): Promise<HomepageContent.Card> {
		return toHomepageContentCard(
			await this._contents.create({
				id: request.id,
				locale: request.locale,
				blocks: toHomepageBlocks(request),
			}),
		);
	}

	@Patch(':locale')
	@ApiSecurity(ADMIN_KEY_SCHEME)
	@ApiOperation({ summary: 'Replace blocks of the homepage content' })
	@ApiBody({ type: HomepageContent.UpdateRequest })
	@ApiOkResponse({ type: HomepageContent.Card })
	@ApiBadRequestResponse({ type: ErrorResponse })
	@ApiUnauthorizedResponse({ type: ErrorResponse })
	@ApiNotFoundResponse({ type: ErrorResponse })
	async update(
		@Param() { locale }: HomepageContent.LocaleParams,
		@StrictBody() request: HomepageContent.UpdateRequest,
	): Promise<HomepageContent.Card> {
		return toHomepageContentCard(
			await this._contents.update(locale, toHomepageBlocksPatch(request)),
		);
	}
}
